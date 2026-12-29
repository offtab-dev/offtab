import { createRequire } from 'node:module';
import { join } from 'node:path';
import { app } from 'electron';
import type * as esbuild from 'esbuild';

const PATH_VARIABLE = 'ESBUILD_BINARY_PATH';

/** The part of esbuild that Offtab uses. */
export type Esbuild = Pick<typeof esbuild, 'build'>;

const programPath = (): string => {
  const isWindows = process.platform === 'win32';
  if (app.isPackaged) return join(process.resourcesPath, isWindows ? 'esbuild.exe' : 'esbuild');
  const library = createRequire(import.meta.url).resolve('esbuild');
  const program = isWindows ? 'esbuild.exe' : 'bin/esbuild';
  return createRequire(library).resolve(`@esbuild/${process.platform}-${process.arch}/${program}`);
};

/**
 * Loads esbuild, which starts a program of its own. It reads where that is from the environment, once.
 * The variable then goes, because an app's own esbuild would use Offtab's program too.
 */
export const loadEsbuild = async (): Promise<Esbuild> => {
  const previous = process.env[PATH_VARIABLE];
  process.env[PATH_VARIABLE] = programPath();
  try {
    return await import('esbuild');
  } finally {
    if (previous === undefined) Reflect.deleteProperty(process.env, PATH_VARIABLE);
    else process.env[PATH_VARIABLE] = previous;
  }
};
