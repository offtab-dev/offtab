import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { delimiter, dirname, join } from 'node:path';
import type { ClientFiles } from './client-files';
import type { AppNode } from './computer-node';
import { nodeEnvironment } from './computer-node';
import { DATA_DIR } from './data-folder';

const SHIM_DIR = join(DATA_DIR, 'bin');
const EXECUTABLE = 0o755;

const posixQuote = (text: string): string => `'${text.replaceAll("'", String.raw`'\''`)}'`;

const posixShim = (node: AppNode, registerUrl: string): string => {
  const settings = Object.entries(nodeEnvironment(node)).map(
    ([name, value]) => `${name}=${value} `,
  );
  const command = `${posixQuote(node.path)} --import ${posixQuote(registerUrl)}`;
  return `#!/bin/sh\n${settings.join('')}exec ${command} "$@"\n`;
};

/** In a `.cmd` file, `%20` would mean the second argument and a 0. */
const windowsQuote = (text: string): string => `"${text.replaceAll('%', '%%')}"`;

const windowsShim = (node: AppNode, registerUrl: string): string => {
  const settings = Object.entries(nodeEnvironment(node)).map(
    ([name, value]) => `set ${name}=${value}\r\n`,
  );
  const command = `${windowsQuote(node.path)} --import ${windowsQuote(registerUrl)}`;
  return `@echo off\r\n${settings.join('')}${command} %*\r\n`;
};

/**
 * Writes a `node` command that runs the Node for apps, so they also work on machines without one.
 * What it runs can import `offtab`. Written at every start, because the Node can change between runs.
 * Returns the PATH for apps' programs, where the command comes first.
 */
export const writeNodeShim = async (
  { nodeRegisterUrl }: Pick<ClientFiles, 'nodeRegisterUrl'>,
  node: AppNode,
  folder: string = SHIM_DIR,
): Promise<string> => {
  const isWindows = process.platform === 'win32';
  const file = join(folder, isWindows ? 'node.cmd' : 'node');
  await mkdir(folder, { recursive: true });
  const shimFor = isWindows ? windowsShim : posixShim;
  await writeFile(file, shimFor(node, nodeRegisterUrl));
  await chmod(file, EXECUTABLE);
  const path = [folder, process.env.PATH ?? ''];
  // Its npm is beside it. Last, so that it doesn't change which other programs are found.
  if (node.source !== 'built-in') path.push(dirname(node.path));
  return path.join(delimiter);
};
