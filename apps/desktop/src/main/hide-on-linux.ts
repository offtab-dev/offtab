import { stat } from 'node:fs/promises';
import hideFolders from './hide-folders.sh?raw';
import type { Program } from './sandbox';

/** Root here is only root of the namespace: it's still the user to everything outside. */
const NEW_NAMESPACE = ['--user', '--map-root-user', '--mount', '--propagation', 'slave'];

const isFolder = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

/** Makes the folders look empty. Leaves out any that don't exist, which can't be covered. */
export const hideOnLinux = async (
  folders: readonly string[],
  { program, args }: Program,
): Promise<Program> => {
  const found = await Promise.all(folders.map(isFolder));
  const existing = folders.filter((_folder, index) => found[index]);
  const ids = [process.getuid?.(), process.getgid?.()].map(String);
  const script = ['sh', '-c', hideFolders, 'sh', ...ids, String(existing.length), ...existing];
  return { program: 'unshare', args: [...NEW_NAMESPACE, '--', ...script, program, ...args] };
};
