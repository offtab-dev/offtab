import { createHash } from 'node:crypto';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const NO_FILES = 'none';
const STAMP_LENGTH = 12;

const describeFile = async (folder: string, path: string): Promise<string> => {
  try {
    const { mtimeMs, ctimeMs, size } = await stat(join(folder, path));
    return [path, mtimeMs, ctimeMs, size].join(':');
  } catch {
    return path; // Deleted since the folder was listed.
  }
};

/** Text that changes when any file in an app's `ui` folder does. It only looks, so it never fails. */
export const stampUiFolder = async (appFolder: string | undefined): Promise<string> => {
  if (appFolder === undefined) return NO_FILES;
  const folder = join(appFolder, 'ui');
  try {
    const paths = (await readdir(folder, { recursive: true })).sort();
    const files = await Promise.all(paths.map((path) => describeFile(folder, path)));
    return createHash('sha256').update(files.join('\n')).digest('hex').slice(0, STAMP_LENGTH);
  } catch {
    return NO_FILES;
  }
};
