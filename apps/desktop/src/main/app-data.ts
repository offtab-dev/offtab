import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_DIR } from './data-folder';

const OWNER_ONLY = 0o700;

/** Holds a folder for each app's data. */
export const APP_DATA_DIR = join(DATA_DIR, 'data');

/** Gives the app's data folder, and makes it if it isn't there. `name` must be a valid app name. */
export const ensureAppFolder = async (name: string, dataRoot: string): Promise<string> => {
  const folder = join(dataRoot, name);
  await mkdir(folder, { recursive: true, mode: OWNER_ONLY });
  return folder;
};

/** What each of an app's programs is told about it. Makes the app's data folder. */
export const appEnvironment = async (
  name: string,
  dataRoot: string,
): Promise<Readonly<Record<string, string>>> => {
  const folder = await ensureAppFolder(name, dataRoot);
  return { OFFTAB_APP_NAME: name, OFFTAB_DATA_DIR: folder };
};

/** `name` must be a valid app name, so the path can't leave the data folder. */
export const deleteAppData = async (name: string): Promise<void> => {
  await rm(join(APP_DATA_DIR, name), { recursive: true, force: true });
};
