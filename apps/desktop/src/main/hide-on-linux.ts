import { access } from 'node:fs/promises';
import hidePaths from './hide-paths.sh?raw';
import type { Program } from './sandbox';

/** Root here is only root of the namespace: it's still the user to everything outside. */
const NEW_NAMESPACE = ['--user', '--map-root-user', '--mount', '--propagation', 'slave'];

const exists = async (path: string): Promise<boolean> => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
};

/** Makes folders look empty, and sockets refuse to connect. Leaves out any that don't exist. */
export const hideOnLinux = async (
  paths: readonly string[],
  { program, args }: Program,
): Promise<Program> => {
  const found = await Promise.all(paths.map(exists));
  const existing = paths.filter((_path, index) => found[index]);
  const ids = [process.getuid?.(), process.getgid?.()].map(String);
  const script = ['sh', '-c', hidePaths, 'sh', ...ids, String(existing.length), ...existing];
  return { program: 'unshare', args: [...NEW_NAMESPACE, '--', ...script, program, ...args] };
};
