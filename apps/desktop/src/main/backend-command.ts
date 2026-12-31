import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import { OfftabError } from '../shared/errors';
import type { AppNode } from '../shared/node-status';
import type { AppPython } from './app-python';
import { pythonPathFor } from './client-files';
import type { ClientFiles } from './client-files';
import { nodeEnvironment } from './computer-node';

export type BackendConfig = NonNullable<Manifest['backend']>;
type BackendType = NonNullable<BackendConfig['type']>;

const NODE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts']);

export const backendTypeOf = ({ type, entryPoint }: BackendConfig): BackendType => {
  if (type) return type;
  const extension = extname(entryPoint).toLowerCase();
  if (NODE_EXTENSIONS.has(extension)) return 'node';
  return extension === '.py' ? 'python' : 'exec';
};

export interface BackendCommand {
  readonly program: string;
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string>>;
}

interface CommandDeps {
  readonly node: AppNode;
  /** Only called for a Python backend. */
  readonly findPython: () => Promise<AppPython>;
  readonly clients: ClientFiles;
}

/** How to run a backend's file. */
export const backendCommand = async (
  config: BackendConfig,
  appFolder: string,
  { node, findPython, clients }: CommandDeps,
): Promise<BackendCommand> => {
  const file = join(appFolder, config.entryPoint);
  if (!existsSync(file)) {
    throw new OfftabError('BACKEND_FILE_MISSING', `There's no ${config.entryPoint} to run.`);
  }
  const type = backendTypeOf(config);
  if (type === 'node') {
    const args = ['--import', clients.nodeRegisterUrl, file];
    return { program: node.path, args, env: nodeEnvironment(node) };
  }
  if (type === 'exec') return { program: file, args: [], env: {} };
  const { path, env } = await findPython();
  const pythonPath = pythonPathFor(clients, env.PYTHONPATH);
  // Without PYTHONUNBUFFERED, Python holds its output back, and a crash leaves an empty log.
  const pythonEnv = { ...env, PYTHONPATH: pythonPath, PYTHONUNBUFFERED: '1' };
  return { program: path, args: [file], env: pythonEnv };
};
