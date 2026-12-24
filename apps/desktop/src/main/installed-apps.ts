import { readFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { DATA_DIR } from './data-folder';
import { writeJsonFileSync } from './json-file';
import type { Logger } from './logger';

const APPS_FILE = join(DATA_DIR, 'apps.json');

const installedAppSchema = z.object({
  isEnabled: z.boolean(),
  /** The folder's name inside the apps directory. */
  folder: z.string(),
  /** Compared with `app.json` to know when to run `onUpdate`. */
  lastSeenVersion: z.string(),
  /** What the user agreed to at review. `null` until then. */
  approved: z
    .object({
      permissions: z.record(z.string(), z.unknown()),
      hooks: z.record(z.string(), z.string()),
    })
    .nullable(),
});

const appsFileSchema = z.record(z.string(), installedAppSchema);

export type InstalledApp = z.infer<typeof installedAppSchema>;

export interface InstalledApps {
  /** Every known app by its `name`, including apps whose folder has gone. */
  readonly getAll: () => ReadonlyMap<string, InstalledApp>;
  readonly set: (name: string, app: InstalledApp) => void;
  /** Forgets an app. Only call this once the user has said what to do with its data. */
  readonly remove: (name: string) => void;
}

const readIfExists = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
};

const parseApps = (text: string): Record<string, InstalledApp> | undefined => {
  try {
    return appsFileSchema.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
};

/** Reads the file. A corrupt one is moved aside, so nothing in it is lost, and Offtab starts empty. */
const readApps = async (file: string, logger: Logger): Promise<Record<string, InstalledApp>> => {
  const text = await readIfExists(file);
  if (text === undefined) return {};

  const apps = parseApps(text);
  if (apps) return apps;

  const backup = `${file}.corrupt-${String(Date.now())}`;
  await rename(file, backup);
  logger.warn('apps.json was corrupt. Starting with no installed apps.', { backup });
  return {};
};

/** Which apps are enabled and what was approved, saved in `~/.offtab/apps.json`. */
export const loadInstalledApps = async (
  logger: Logger,
  file: string = APPS_FILE,
): Promise<InstalledApps> => {
  // A map, because an app may be called "constructor", which every plain object already has.
  let apps: ReadonlyMap<string, InstalledApp> = new Map(
    Object.entries(await readApps(file, logger)),
  );

  const save = (updated: ReadonlyMap<string, InstalledApp>): void => {
    writeJsonFileSync(file, Object.fromEntries(updated));
    apps = updated;
  };

  return {
    getAll: () => apps,
    set: (name, app) => {
      save(new Map(apps).set(name, app));
    },
    remove: (name) => {
      save(new Map([...apps].filter(([each]) => each !== name)));
    },
  };
};
