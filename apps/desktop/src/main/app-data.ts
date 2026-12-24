import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_DIR } from './data-folder';

/** `name` must be a valid app name, so the path can't leave the data folder. */
export const deleteAppData = async (name: string): Promise<void> => {
  await rm(join(DATA_DIR, 'data', name), { recursive: true, force: true });
};
