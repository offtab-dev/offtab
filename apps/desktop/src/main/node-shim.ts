import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ClientFiles } from './client-files';
import { DATA_DIR } from './data-folder';

const SHIM_DIR = join(DATA_DIR, 'bin');
const EXECUTABLE = 0o755;

const posixQuote = (text: string): string => `'${text.replaceAll("'", String.raw`'\''`)}'`;

const posixShim = (electronPath: string, registerUrl: string): string => {
  const command = `${posixQuote(electronPath)} --import ${posixQuote(registerUrl)}`;
  return `#!/bin/sh\nELECTRON_RUN_AS_NODE=1 exec ${command} "$@"\n`;
};

/** In a `.cmd` file, `%20` would mean the second argument and a 0. */
const windowsQuote = (text: string): string => `"${text.replaceAll('%', '%%')}"`;

const windowsShim = (electronPath: string, registerUrl: string): string => {
  const command = `${windowsQuote(electronPath)} --import ${windowsQuote(registerUrl)}`;
  return `@echo off\r\nset ELECTRON_RUN_AS_NODE=1\r\n${command} %*\r\n`;
};

/**
 * Writes a `node` command that runs Electron's own Node, so apps work on machines without Node.
 * What it runs can import `offtab`.
 * Written at every start, because Offtab's path can change between runs. Returns its folder.
 */
export const writeNodeShim = async (
  { nodeRegisterUrl }: Pick<ClientFiles, 'nodeRegisterUrl'>,
  electronPath: string = process.execPath,
  folder: string = SHIM_DIR,
): Promise<string> => {
  const isWindows = process.platform === 'win32';
  const file = join(folder, isWindows ? 'node.cmd' : 'node');
  await mkdir(folder, { recursive: true });
  const shimFor = isWindows ? windowsShim : posixShim;
  await writeFile(file, shimFor(electronPath, nodeRegisterUrl));
  await chmod(file, EXECUTABLE);
  return folder;
};
