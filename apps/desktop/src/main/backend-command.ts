import { existsSync } from 'node:fs';
import { delimiter, extname, join } from 'node:path';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import { OfftabError } from '../shared/errors';
import type { AppPython } from './app-python';
import type { ClientFiles } from './client-files';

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

/** How to run a backend's file. `findPython` is only called for a Python one. */
export const backendCommand = async (
  config: BackendConfig,
  appFolder: string,
  findPython: () => Promise<AppPython>,
  { nodeRegisterUrl, pythonFolder }: ClientFiles,
): Promise<BackendCommand> => {
  const file = join(appFolder, config.entryPoint);
  if (!existsSync(file)) {
    throw new OfftabError('BACKEND_FILE_MISSING', `There's no ${config.entryPoint} to run.`);
  }
  const type = backendTypeOf(config);
  if (type === 'node') {
    const args = ['--import', nodeRegisterUrl, file];
    return { program: process.execPath, args, env: { ELECTRON_RUN_AS_NODE: '1' } };
  }
  if (type === 'exec') return { program: file, args: [], env: {} };
  const { path, env } = await findPython();
  const packages = env.PYTHONPATH ?? process.env.PYTHONPATH;
  const pythonPath = packages ? [pythonFolder, packages].join(delimiter) : pythonFolder;
  // Without PYTHONUNBUFFERED, Python holds its output back, and a crash leaves an empty log.
  const pythonEnv = { ...env, PYTHONPATH: pythonPath, PYTHONUNBUFFERED: '1' };
  return { program: path, args: [file], env: pythonEnv };
};
