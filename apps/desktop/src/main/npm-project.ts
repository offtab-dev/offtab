import { existsSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';
import { readIfExists, readJsonObject } from './json-file';
import type { JsonObject } from './json-file';
import { isMadeByUser } from './package-marker';

export const PACKAGE_FILE = 'package.json';
export const NPM_LOCKFILE = 'package-lock.json';
export const PNPM_LOCKFILE = 'pnpm-lock.yaml';

/** Offtab doesn't use the tools that these are for. */
const OTHER_LOCKFILES = ['npm-shrinkwrap.json', 'yarn.lock', 'bun.lock', 'bun.lockb'];
const dependenciesSchema = z.record(z.string(), z.string());

/** What an app's folder says about its npm packages. */
export interface NpmProject {
  /** The app's folder, with no links in its path. */
  readonly folder: string;
  /** Everything in `package.json`. */
  readonly file: JsonObject;
  /** The text of each lockfile that npm or pnpm can use, by its name. */
  readonly lockfiles: Readonly<Record<string, string | undefined>>;
  /** Whether the user installs its packages, so Offtab mustn't. */
  readonly isManagedByUser: boolean;
}

const isInWorkspace = async (folder: string): Promise<boolean> => {
  if (existsSync(join(folder, 'pnpm-workspace.yaml'))) return true;
  const text = await readIfExists(join(folder, PACKAGE_FILE));
  if (text?.includes('"workspaces"')) return true;
  const parent = dirname(folder);
  return parent === folder ? false : isInWorkspace(parent);
};

const isManagedByUser = async (folder: string): Promise<boolean> => {
  if (OTHER_LOCKFILES.some((file) => existsSync(join(folder, file)))) return true;
  if (await isMadeByUser(join(folder, 'node_modules'))) return true;
  return isInWorkspace(folder);
};

/** Git, URL and folder versions all have one of these. */
const isFromRegistry = (version: string): boolean => !/[:/]/.test(version);

/** The packages an app runs with. Its `devDependencies` are only for editors. */
export const dependenciesOf = ({ file }: Pick<NpmProject, 'file'>): Record<string, string> => {
  const { success, data } = dependenciesSchema.safeParse(file.dependencies ?? {});
  if (!success) {
    throw new OfftabError('DATA_CORRUPT', "The dependencies in package.json aren't valid.");
  }
  const other = Object.keys(data).find((name) => !isFromRegistry(data[name] ?? ''));
  if (other === undefined) return data;
  throw new OfftabError(
    'PACKAGE_NOT_FROM_REGISTRY',
    `${other} doesn't come from the npm registry, so Offtab can't install it. Run npm install in the app's folder.`,
  );
};

export const readNpmProject = async (path: string): Promise<NpmProject> => {
  const folder = await realpath(path);
  const names = [NPM_LOCKFILE, PNPM_LOCKFILE];
  const texts = await Promise.all(names.map((name) => readIfExists(join(folder, name))));
  return {
    folder,
    file: await readJsonObject(join(folder, PACKAGE_FILE)),
    lockfiles: Object.fromEntries(names.map((name, index) => [name, texts[index]])),
    isManagedByUser: await isManagedByUser(folder),
  };
};
