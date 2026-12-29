import { cp, mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import type { OutputFile } from 'esbuild';
import { OfftabError } from '../shared/errors';
import type { CheckPath } from './build-path-check';
import type { OutputName } from './build-plan';
import { readIfExists } from './json-file';

/** Marks a folder as Offtab's, and says what it was built from. */
const MARKER = '.built-by-offtab';
const WORK_FOLDER = '.offtab-build';

export interface BuiltOutput {
  readonly name: OutputName;
  readonly files: readonly OutputFile[];
}

const listIfExists = async (folder: string): Promise<readonly string[]> => {
  try {
    return await readdir(folder);
  } catch {
    return [];
  }
};

/** What a folder was last built from, or `undefined` if Offtab didn't build it. */
export const readBuiltStamp = (folder: string, name: OutputName): Promise<string | undefined> =>
  readIfExists(join(folder, name, MARKER));

/** A build replaces the whole folder, so it mustn't have anything in it that someone wrote. */
export const checkReplaceable = async (folder: string, name: OutputName): Promise<void> => {
  const files = await listIfExists(join(folder, name));
  if (files.length === 0 || files.includes(MARKER)) return;
  throw new OfftabError(
    'APP_BUILD_FAILED',
    `The app's "${name}" folder has files that Offtab didn't build. Delete the folder if you don't need them. If you build the app yourself, add a "build" script to its package.json.`,
  );
};

const copyPublicFiles = async (
  folder: string,
  target: string,
  checkPath: CheckPath,
): Promise<void> => {
  const source = join(folder, 'public');
  if ((await listIfExists(source)).length === 0) return;
  const canCopy = async (path: string): Promise<boolean> => {
    await checkPath(path);
    return true;
  };
  await cp(source, target, { recursive: true, dereference: true, filter: canCopy });
};

const writeFiles = async (
  folder: string,
  { name, files }: BuiltOutput,
  target: string,
): Promise<void> => {
  for (const { path, contents } of files) {
    const file = join(target, relative(join(folder, name), path));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents);
  }
};

const moveIfExists = async (from: string, to: string): Promise<boolean> => {
  try {
    await rename(from, to);
    return true;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return false;
    throw error;
  }
};

/** Puts the new folder in place of the old one, or puts the old one back. */
const swapIn = async (folder: string, work: string, name: OutputName): Promise<void> => {
  const current = join(folder, name);
  const old = join(work, `old-${name}`);
  const hadOld = await moveIfExists(current, old);
  try {
    await rename(join(work, name), current);
  } catch (error) {
    if (hadOld) await rename(old, current);
    throw error;
  }
};

/** Writes every folder in full before it replaces any, so a failure leaves the app as it was. */
export const replaceOutputs = async (
  folder: string,
  outputs: readonly BuiltOutput[],
  stamp: string,
  checkPath: CheckPath,
): Promise<void> => {
  const work = join(folder, WORK_FOLDER);
  await rm(work, { recursive: true, force: true });
  try {
    for (const output of outputs) {
      const target = join(work, output.name);
      await mkdir(target, { recursive: true });
      if (output.name === 'ui') await copyPublicFiles(folder, target, checkPath);
      await writeFiles(folder, output, target);
      await writeFile(join(target, MARKER), stamp);
    }
    for (const { name } of outputs) await swapIn(folder, work, name);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
};
