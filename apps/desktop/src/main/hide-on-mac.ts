import { realpath } from 'node:fs/promises';
import type { Program } from './sandbox';

/** The rules are checked against real paths. A folder that doesn't exist yet is hidden too. */
const realPathOf = async (path: string): Promise<string> => {
  try {
    return await realpath(path);
  } catch {
    return path;
  }
};

/** Refuses to open the folders, or anything in them. */
export const hideOnMac = async (
  folders: readonly string[],
  { program, args }: Program,
): Promise<Program> => {
  const paths = await Promise.all(folders.map(realPathOf));
  // Paths are parameters, so none of their characters can change the rules.
  const parameters = paths.flatMap((path, index) => ['-D', `FOLDER_${String(index)}=${path}`]);
  const rules = paths.map(
    (_path, index) => `(deny file-read* file-write* (subpath (param "FOLDER_${String(index)}")))`,
  );
  const profile = ['(version 1)', '(allow default)', ...rules].join('\n');
  return {
    program: 'sandbox-exec',
    args: ['-p', profile, ...parameters, '--', program, ...args],
  };
};
