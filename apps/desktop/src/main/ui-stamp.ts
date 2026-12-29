import { join } from 'node:path';
import { listFiles, stampFiles } from './file-stamp';

const NO_FILES = 'none';

/** Text that changes when any file in an app's `ui` folder does. It only looks, so it never fails. */
export const stampUiFolder = async (appFolder: string | undefined): Promise<string> => {
  if (appFolder === undefined) return NO_FILES;
  const folder = join(appFolder, 'ui');
  const paths = await listFiles(folder);
  return paths ? stampFiles(folder, paths) : NO_FILES;
};
