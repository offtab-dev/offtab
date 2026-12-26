import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_DIR } from './data-folder';

/** Holds a folder for each app's data. */
export const APP_DATA_DIR = join(DATA_DIR, 'data');

/** `name` must be a valid app name, so the path can't leave the data folder. */
export const deleteAppData = async (name: string): Promise<void> => {
  await rm(join(APP_DATA_DIR, name), { recursive: true, force: true });
};
