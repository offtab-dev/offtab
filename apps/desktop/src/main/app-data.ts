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

/** Holds a file for each app's secrets, apart from its data, so it can be hidden from apps. */
export const APP_SECRETS_DIR = join(DATA_DIR, 'secrets');

/** Made at the start, because an app's programs could see it if it was made after they started. */
export const ensureSecretsFolder = async (): Promise<void> => {
  await mkdir(APP_SECRETS_DIR, { recursive: true, mode: OWNER_ONLY });
};

export const secretsFileOf = (name: string, secretsRoot: string): string =>
  join(secretsRoot, `${name}.json`);

/** What each of an app's programs is told about it. Makes the app's data folder. */
export const appEnvironment = async (
  name: string,
  dataRoot: string,
): Promise<Readonly<Record<string, string>>> => {
  const folder = await ensureAppFolder(name, dataRoot);
  return { OFFTAB_APP_NAME: name, OFFTAB_DATA_DIR: folder };
};

/** With its secrets. `name` must be a valid app name, so the path can't leave the data folder. */
export const deleteAppData = async (name: string): Promise<void> => {
  await rm(join(APP_DATA_DIR, name), { recursive: true, force: true });
  await rm(secretsFileOf(name, APP_SECRETS_DIR), { force: true });
};
