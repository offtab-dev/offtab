import { stat } from 'node:fs/promises';
import { join, posix } from 'node:path';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import { OfftabError } from '../shared/errors';
import type { UsableApp } from './app-catalogue';
import { readJsonObject } from './json-file';

const SOURCE_TYPES = ['.tsx', '.ts', '.jsx', '.js'];

export type OutputName = 'ui' | 'backend';

/** What to build into one of an app's folders. */
export interface OutputPlan {
  readonly name: OutputName;
  /** Each built file without its folder or `.js`, and the source it's made from. */
  readonly entries: Readonly<Record<string, string>>;
}

const isFolder = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

const isFile = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
};

/** Whether `package.json` says how to build the app, so Offtab leaves it alone. */
const hasOwnBuild = async (folder: string): Promise<boolean> => {
  const { scripts } = await readJsonObject(join(folder, 'package.json'));
  return typeof scripts === 'object' && scripts !== null && 'build' in scripts;
};

const pageFilesOf = ({ ui }: Manifest): readonly string[] => {
  if (!ui) return [];
  const files = [ui.entry, ...ui.pages.map(({ entryPoint }) => entryPoint)];
  return files.filter((file) => file !== undefined).map((file) => posix.normalize(file));
};

const backendFilesOf = ({ backend }: Manifest): readonly string[] => {
  if (!backend) return [];
  const file = posix.normalize(backend.entryPoint);
  return file.startsWith('backend/') ? [file] : [];
};

const findSource = async (folder: string, file: string): Promise<string> => {
  const base = `src/${file.slice(0, -'.js'.length)}`;
  for (const type of file.endsWith('.js') ? SOURCE_TYPES : []) {
    if (await isFile(join(folder, base + type))) return base + type;
  }
  throw new OfftabError(
    'APP_BUILD_FAILED',
    `app.json names ${file}, but there's no .tsx, .ts, .jsx or .js file in src to make it from.`,
  );
};

const planOutput = async (
  folder: string,
  name: OutputName,
  files: readonly string[],
): Promise<readonly OutputPlan[]> => {
  if (files.length === 0 || !(await isFolder(join(folder, 'src', name)))) return [];
  const entries: Record<string, string> = {};
  for (const file of files) {
    entries[file.slice(`${name}/`.length, -'.js'.length)] = await findSource(folder, file);
  }
  return [{ name, entries }];
};

/** What Offtab has to build for an app. Empty for one with its own build, or nothing to build. */
export const planBuild = async ({
  path,
  manifest,
}: Pick<UsableApp, 'path' | 'manifest'>): Promise<readonly OutputPlan[]> => {
  if (await hasOwnBuild(path)) return [];
  return [
    ...(await planOutput(path, 'ui', pageFilesOf(manifest))),
    ...(await planOutput(path, 'backend', backendFilesOf(manifest))),
  ];
};
