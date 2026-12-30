import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { removeFolder, restorePrevious, swapIn } from './folder-swap';
import type { FolderSwap } from './folder-swap';
import { readIfExists, readJsonObject } from './json-file';
import { packagesInLockfile } from './npm-lockfile';
import { LOCKFILE, MARKER, PACKAGE_FILE, PACKAGES_FOLDER, readNpmProject } from './npm-project';
import type { NpmProject } from './npm-project';
import type { RunPnpm } from './pnpm-runner';
import { createTurns } from './turns';

const INDENT = 2;
const RESOLVE_ONLY = '--lockfile-only';
/** pnpm won't change a lockfile on a CI server unless it's told to. */
const RESOLVE_AGAIN = ['install', '--no-frozen-lockfile'];

interface PackagesApp {
  readonly name: string;
  readonly path: string;
}

/** An app's npm packages. If anything fails, the app keeps the packages it had. */
export interface NpmPackages {
  /** Adds a package, in its newest version that's old enough. */
  readonly add: (app: PackagesApp, name: string) => Promise<void>;
  readonly remove: (app: PackagesApp, name: string) => Promise<void>;
  /** Makes `node_modules` match `package.json` and the lockfile. */
  readonly install: (app: PackagesApp) => Promise<void>;
}

interface NpmPackagesDeps {
  readonly runPnpm: RunPnpm;
}

const hashOfText = (text: string): string => createHash('sha256').update(text).digest('hex');
const toJson = (value: unknown): string => `${JSON.stringify(value, null, INDENT)}\n`;

const foldersIn = (folder: string): FolderSwap & { readonly work: string } => {
  const work = join(folder, PACKAGES_FOLDER);
  return {
    work,
    current: join(folder, 'node_modules'),
    staged: join(work, 'node_modules'),
    previous: join(work, 'previous'),
  };
};

/** Copies only what pnpm needs, so an app's scripts and pnpm settings do nothing. */
const prepareWork = async ({ dependencies, lockfile }: NpmProject, work: string): Promise<void> => {
  await removeFolder(work);
  await mkdir(work);
  await writeFile(join(work, PACKAGE_FILE), toJson({ private: true, dependencies }));
  if (lockfile !== undefined) await writeFile(join(work, LOCKFILE), lockfile);
};

/** Saves the new versions in the app, each file in one step. */
const saveVersions = async ({ folder, file }: NpmProject, work: string): Promise<void> => {
  const { dependencies = {} } = await readJsonObject(join(work, PACKAGE_FILE));
  await writeFile(join(work, PACKAGE_FILE), toJson({ ...file, dependencies }));
  await rename(join(work, LOCKFILE), join(folder, LOCKFILE));
  await rename(join(work, PACKAGE_FILE), join(folder, PACKAGE_FILE));
};

/** Works out every version, checks where they come from, then downloads exactly those. */
const update = async (
  { runPnpm }: NpmPackagesDeps,
  appName: string,
  project: NpmProject,
  resolveArgs: readonly string[],
): Promise<void> => {
  const { work, ...folders } = foldersIn(project.folder);
  if (project.lockfile !== undefined) packagesInLockfile(project.lockfile);
  await prepareWork(project, work);
  try {
    await runPnpm(appName, work, [...resolveArgs, RESOLVE_ONLY]);
    const lockfile = await readFile(join(work, LOCKFILE), 'utf8');
    const packages = packagesInLockfile(lockfile);
    if (packages.length > 0) {
      await runPnpm(appName, work, ['install', '--frozen-lockfile']);
      await writeFile(join(folders.staged, MARKER), hashOfText(lockfile));
    }
    await swapIn(folders, () => saveVersions(project, work));
  } finally {
    await removeFolder(work);
  }
};

const readProject = async (path: string): Promise<NpmProject> => {
  const project = await readNpmProject(path);
  await restorePrevious(foldersIn(project.folder));
  return project;
};

const install = async (deps: NpmPackagesDeps, { name, path }: PackagesApp): Promise<void> => {
  const project = await readProject(path);
  const { current } = foldersIn(project.folder);
  const { lockfile, dependencies } = project;
  if (Object.keys(dependencies).length === 0) {
    await removeFolder(current);
    return;
  }
  const installed = await readIfExists(join(current, MARKER));
  if (lockfile !== undefined && installed === hashOfText(lockfile)) return;
  await update(deps, name, project, RESOLVE_AGAIN);
};

export const createNpmPackages = (deps: NpmPackagesDeps): NpmPackages => {
  const inTurn = createTurns();
  return {
    add: (app, name) =>
      inTurn(app.name, async () => {
        const project = await readProject(app.path);
        await update(deps, app.name, project, ['add', `${name}@latest`, '--save-exact']);
      }),
    remove: (app, name) =>
      inTurn(app.name, async () => {
        const project = await readProject(app.path);
        if (!Object.hasOwn(project.dependencies, name)) return;
        const others = Object.entries(project.dependencies).filter(([other]) => other !== name);
        const dependencies = Object.fromEntries(others);
        await update(deps, app.name, { ...project, dependencies }, RESOLVE_AGAIN);
      }),
    install: (app) => inTurn(app.name, () => install(deps, app)),
  };
};
