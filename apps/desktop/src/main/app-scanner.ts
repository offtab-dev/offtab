import { readdir, readFile, readlink, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import { parseManifest } from '@offtab/manifest/parse-manifest';
import type { ManifestResult } from '@offtab/manifest/parse-manifest';

export interface ScannedApp {
  /** The folder's name inside the apps directory. */
  readonly folder: string;
  readonly result: ManifestResult;
  /** The last manifest that worked, so an app being edited keeps its name while it's broken. */
  readonly lastManifest: Manifest | undefined;
  /** Where the folder really is, when it's a symlink. */
  readonly linkTarget: string | undefined;
}

interface CachedApp extends ScannedApp {
  /** Changes whenever `app.json` does. */
  readonly stamp: string;
}

const stampOf = async (file: string): Promise<string | undefined> => {
  try {
    const { mtimeMs, ctimeMs, size } = await stat(file);
    return [mtimeMs, ctimeMs, size].join(':');
  } catch {
    return undefined;
  }
};

const linkTargetOf = async (directory: string, folder: string): Promise<string | undefined> => {
  try {
    return resolve(directory, await readlink(join(directory, folder)));
  } catch {
    return undefined; // Not a symlink.
  }
};

const readManifest = async (file: string): Promise<ManifestResult> => {
  try {
    return parseManifest(await readFile(file, 'utf8'));
  } catch {
    return { ok: false, problems: ["app.json: can't be read"] };
  }
};

const listFolders = async (directory: string): Promise<readonly string[] | undefined> => {
  try {
    const names = await readdir(directory);
    return names.filter((name) => !name.startsWith('.')).sort();
  } catch {
    return undefined;
  }
};

/**
 * Finds the folders that contain an `app.json`, following symlinks. It gives `undefined` when the
 * apps directory can't be read, which isn't the same as having no apps. Each `app.json` is only
 * read again when it changes, so scanning often is cheap.
 */
export const createAppScanner = () => {
  let cache: ReadonlyMap<string, CachedApp> = new Map();

  const scanFolder = async (directory: string, folder: string): Promise<CachedApp | undefined> => {
    const file = join(directory, folder, 'app.json');
    const stamp = await stampOf(file);
    if (stamp === undefined) return undefined;

    const linkTarget = await linkTargetOf(directory, folder);
    const cached = cache.get(file);
    if (cached?.stamp === stamp) return { ...cached, linkTarget };
    const result = await readManifest(file);
    const lastManifest = result.ok ? result.manifest : cached?.lastManifest;
    return { folder, stamp, linkTarget, result, lastManifest };
  };

  return async (directory: string): Promise<readonly ScannedApp[] | undefined> => {
    const folders = await listFolders(directory);
    if (!folders) return undefined;

    const scanned = await Promise.all(folders.map((folder) => scanFolder(directory, folder)));
    const apps = scanned.filter((app) => app !== undefined);
    cache = new Map(apps.map((app) => [join(directory, app.folder, 'app.json'), app]));
    return apps;
  };
};
