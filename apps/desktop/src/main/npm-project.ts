import { existsSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';
import { readIfExists, readJsonObject } from './json-file';
import type { JsonObject } from './json-file';

/** Where packages are prepared, inside the app's folder. */
export const PACKAGES_FOLDER = '.offtab-packages';
export const PACKAGE_FILE = 'package.json';
export const LOCKFILE = 'pnpm-lock.yaml';
/** Marks a `node_modules` as Offtab's. Holds the hash of the lockfile it came from. */
export const MARKER = '.installed-by-offtab';

const OTHER_LOCKFILES = [
  'package-lock.json',
  'npm-shrinkwrap.json',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
];
const dependenciesSchema = z.record(z.string(), z.string());

/** What an app's folder says about its npm packages. */
export interface NpmProject {
  /** The app's folder, with no links in its path. */
  readonly folder: string;
  /** Everything in `package.json`. */
  readonly file: JsonObject;
  /** The packages it runs with, and their versions. Its `devDependencies` are only for editors. */
  readonly dependencies: Readonly<Record<string, string>>;
  readonly lockfile: string | undefined;
}

const isInWorkspace = async (folder: string): Promise<boolean> => {
  if (existsSync(join(folder, 'pnpm-workspace.yaml'))) return true;
  const text = await readIfExists(join(folder, PACKAGE_FILE));
  if (text?.includes('"workspaces"')) return true;
  const parent = dirname(folder);
  return parent === folder ? false : isInWorkspace(parent);
};

/** Offtab mustn't replace packages that the user installs another way. */
const checkManaged = async (folder: string): Promise<void> => {
  const modules = join(folder, 'node_modules');
  const isTheirs = existsSync(modules) && !existsSync(join(modules, MARKER));
  const hasOtherLockfile = OTHER_LOCKFILES.some((file) => existsSync(join(folder, file)));
  if (!isTheirs && !hasOtherLockfile && !(await isInWorkspace(folder))) return;
  throw new OfftabError(
    'PACKAGES_MANAGED_ELSEWHERE',
    "This app's packages were installed outside Offtab, so Offtab leaves them alone.",
  );
};

/** Git, URL and folder versions all have one of these. */
const isFromRegistry = (version: string): boolean => !/[:/]/.test(version);

const readDependencies = (file: JsonObject): Readonly<Record<string, string>> => {
  const { success, data } = dependenciesSchema.safeParse(file.dependencies ?? {});
  if (!success) {
    throw new OfftabError('DATA_CORRUPT', "The dependencies in package.json aren't valid.");
  }
  const other = Object.keys(data).find((name) => !isFromRegistry(data[name] ?? ''));
  if (other === undefined) return data;
  throw new OfftabError(
    'PACKAGE_NOT_FROM_REGISTRY',
    `${other} doesn't come from the npm registry, so Offtab can't install it.`,
  );
};

/** Reads an app's npm files. Refuses an app whose packages Offtab can't look after. */
export const readNpmProject = async (path: string): Promise<NpmProject> => {
  const folder = await realpath(path);
  await checkManaged(folder);
  const file = await readJsonObject(join(folder, PACKAGE_FILE));
  const lockfile = await readIfExists(join(folder, LOCKFILE));
  return { folder, file, dependencies: readDependencies(file), lockfile };
};
