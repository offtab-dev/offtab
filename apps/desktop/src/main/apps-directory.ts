import { mkdir, mkdtemp, readdir, rmdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';
import { DATA_DIR } from './data-folder';
import { readJsonFile, writeJsonFile } from './json-file';

const CONFIG_FILE = join(DATA_DIR, 'config.json');
const SUGGESTED_NAME = 'offtab-apps';

// Loose, so saving the directory keeps settings that other versions of Offtab wrote.
const configSchema = z.looseObject({ appsDirectory: z.string().optional() });

interface Locations {
  readonly configFile: string;
  readonly home: string;
}

export interface AppsDirectoryStatus {
  readonly state: 'unset' | 'missing' | 'ready';
  readonly path: string;
}

export interface AppsDirectory {
  /** Checks the disk each time, because the folder can go while Offtab runs. */
  readonly getStatus: () => Promise<AppsDirectoryStatus>;
  /** Creates the folder if needed, checks Offtab can use it, and gives its full path. */
  readonly prepare: (path: string) => Promise<string>;
  /** Prepares the folder, and saves it as the apps directory. */
  readonly choose: (path: string) => Promise<void>;
}

/** Turns a leading `~` into the home folder. */
export const expandHome = (path: string, home: string): string =>
  /^~(?=$|[\\/])/.test(path) ? join(home, path.slice(1)) : path;

/** Writes the home folder as `~`, for display. */
export const shortenHome = (path: string, home: string): string =>
  path.startsWith(home + sep) ? `~${path.slice(home.length)}` : path;

const isFolder = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

const errorCodeOf = (error: unknown): unknown => {
  if (error instanceof Error && 'code' in error) return error.code;
  return undefined;
};

const createFolder = async (path: string): Promise<void> => {
  try {
    await mkdir(path, { recursive: true });
  } catch (cause) {
    const code = errorCodeOf(cause);
    if (code === 'EEXIST' || code === 'ENOTDIR') {
      throw new OfftabError(
        'APPS_DIRECTORY_NOT_A_FOLDER',
        'That path is a file, or is inside one. Choose a folder.',
        { cause },
      );
    }
    throw new OfftabError(
      'APPS_DIRECTORY_NOT_CREATED',
      "Offtab can't create that folder. Check its permissions, or choose another folder.",
      { cause },
    );
  }
};

/** Really reads and writes, because permission flags alone are unreliable on Windows. */
const checkUsable = async (path: string): Promise<void> => {
  try {
    await readdir(path);
    await rmdir(await mkdtemp(join(path, '.offtab-check-')));
  } catch (cause) {
    throw new OfftabError(
      'APPS_DIRECTORY_NOT_WRITABLE',
      "Offtab can't read and write in that folder. Check its permissions, or choose another folder.",
      { cause },
    );
  }
};

/** The folder that holds the user's apps, saved in `~/.offtab/config.json`. */
export const loadAppsDirectory = async (
  { configFile, home }: Locations = { configFile: CONFIG_FILE, home: homedir() },
): Promise<AppsDirectory> => {
  let config = await readJsonFile(configFile, configSchema, {});

  const prepare = async (path: string): Promise<string> => {
    const expanded = expandHome(path.trim(), home);
    if (!isAbsolute(expanded)) {
      throw new OfftabError(
        'APPS_DIRECTORY_NOT_ABSOLUTE',
        `Enter a full path, such as ${join('~', SUGGESTED_NAME)}.`,
      );
    }
    const folder = resolve(expanded);
    await createFolder(folder);
    await checkUsable(folder);
    return folder;
  };

  return {
    prepare,
    getStatus: async () => {
      const path = config.appsDirectory;
      if (path === undefined) return { state: 'unset', path: join(home, SUGGESTED_NAME) };
      return { state: (await isFolder(path)) ? 'ready' : 'missing', path };
    },
    choose: async (path) => {
      const updated = { ...config, appsDirectory: await prepare(path) };
      await writeJsonFile(configFile, updated);
      config = updated;
    },
  };
};
