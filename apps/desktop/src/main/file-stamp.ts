import { createHash } from 'node:crypto';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const STAMP_LENGTH = 12;

const describeFile = async (folder: string, path: string): Promise<string> => {
  try {
    const { mtimeMs, ctimeMs, size } = await stat(join(folder, path));
    return [path, mtimeMs, ctimeMs, size].join(':');
  } catch {
    return path; // Deleted since the folder was listed, or never there.
  }
};

/** Everything in a folder and the ones inside it, or `undefined` if it can't be read. */
export const listFiles = async (folder: string): Promise<readonly string[] | undefined> => {
  try {
    return (await readdir(folder, { recursive: true })).sort();
  } catch {
    return undefined;
  }
};

/** Text that changes when any of the files do. */
export const stampFiles = async (folder: string, paths: readonly string[]): Promise<string> => {
  const files = await Promise.all(paths.map((path) => describeFile(folder, path)));
  return createHash('sha256').update(files.join('\n')).digest('hex').slice(0, STAMP_LENGTH);
};
