import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_DIR } from './data-folder';

const SHIM_DIR = join(DATA_DIR, 'bin');
const EXECUTABLE = 0o755;

const posixShim = (electronPath: string): string => {
  const quoted = `'${electronPath.replaceAll("'", String.raw`'\''`)}'`;
  return `#!/bin/sh\nELECTRON_RUN_AS_NODE=1 exec ${quoted} "$@"\n`;
};

const windowsShim = (electronPath: string): string =>
  `@echo off\r\nset ELECTRON_RUN_AS_NODE=1\r\n"${electronPath}" %*\r\n`;

/**
 * Writes a `node` command that runs Electron's own Node, so apps work on machines without Node.
 * Written at every start, because Offtab's path can change between runs. Returns its folder.
 */
export const writeNodeShim = async (
  electronPath: string = process.execPath,
  folder: string = SHIM_DIR,
): Promise<string> => {
  const isWindows = process.platform === 'win32';
  const file = join(folder, isWindows ? 'node.cmd' : 'node');
  await mkdir(folder, { recursive: true });
  await writeFile(file, isWindows ? windowsShim(electronPath) : posixShim(electronPath));
  await chmod(file, EXECUTABLE);
  return folder;
};
