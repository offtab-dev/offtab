import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { removeFolder, restorePrevious, swapIn } from './folder-swap';
import type { FolderSwap } from './folder-swap';
import { readJsonObject } from './json-file';
import { NPM_LOCKFILE, PACKAGE_FILE, PNPM_LOCKFILE, readNpmProject } from './npm-project';
import type { NpmProject } from './npm-project';
import { hashOf, kindOfNode, writeMarker } from './package-marker';
import type { PackageRun, PackageTool } from './package-tool';

const INDENT = 2;
/** Where packages are prepared, inside the app's folder, so they can be moved in one step. */
const WORK_FOLDER = '.offtab-packages';

export const toJson = (value: unknown): string => `${JSON.stringify(value, null, INDENT)}\n`;

export const foldersIn = (folder: string): FolderSwap & { readonly work: string } => {
  const work = join(folder, WORK_FOLDER);
  return {
    work,
    current: join(folder, 'node_modules'),
    staged: join(work, 'node_modules'),
    previous: join(work, 'previous'),
  };
};

/** Reads an app's npm files, after putting back packages that an interrupted install moved. */
export const openNpmProject = async (path: string): Promise<NpmProject> => {
  await restorePrevious(foldersIn(path));
  return readNpmProject(path);
};

/** Copies only what's needed, so an app's own scripts and npm settings do nothing. */
const prepareWork = async (change: PackageChange, work: string): Promise<void> => {
  const { project, dependencies, tool } = change;
  await removeFolder(work);
  await mkdir(work);
  await writeFile(join(work, PACKAGE_FILE), toJson({ private: true, dependencies }));
  const lockfile = project.lockfiles[tool.lockfile];
  if (lockfile !== undefined) await writeFile(join(work, tool.lockfile), lockfile);
};

/** Changes when an app needs other packages. */
export const wantedBy = (dependencies: object, lockfiles: NpmProject['lockfiles']): string =>
  hashOf([dependencies, lockfiles[NPM_LOCKFILE] ?? null, lockfiles[PNPM_LOCKFILE] ?? null]);

export interface PackageChange extends Omit<PackageRun, 'work'> {
  readonly project: NpmProject;
  readonly dependencies: Readonly<Record<string, string>>;
  readonly tool: PackageTool;
  /** For the tool's `resolve`, to do more than follow `dependencies`. */
  readonly resolveArgs?: readonly string[];
  /** Copies the new versions from the work folder to the app's own files. */
  readonly save?: (work: string) => Promise<void>;
  /** Runs the swap while nothing uses the packages. */
  readonly whileStopped?: (swap: () => Promise<void>) => Promise<void>;
}

/** Works out every version, checks where they come from, then downloads exactly those. */
const prepare = async (change: PackageChange, work: string): Promise<void> => {
  const { project, tool, resolveArgs, appName, node, canRunScripts, save } = change;
  const run = { appName, work, node, canRunScripts };
  await prepareWork(change, work);
  await tool.resolve(run, resolveArgs);
  const lockfile = await readFile(join(work, tool.lockfile), 'utf8');
  if (tool.packagesIn(lockfile).length === 0) return;
  await tool.download(run);

  const { dependencies = {} } = await readJsonObject(join(work, PACKAGE_FILE));
  // Without `save`, the app's own files stay as they are.
  const lockfiles = save ? { [tool.lockfile]: lockfile } : project.lockfiles;
  await writeMarker(foldersIn(project.folder).staged, {
    wanted: wantedBy(dependencies as object, lockfiles),
    node: kindOfNode(node),
    couldRunScripts: canRunScripts,
  });
};

const runNow = (swap: () => Promise<void>): Promise<void> => swap();

/** Replaces an app's packages. If anything fails, the app keeps the ones it had. */
export const replacePackages = async (change: PackageChange): Promise<void> => {
  const { save, whileStopped = runNow } = change;
  const { work, ...folders } = foldersIn(change.project.folder);
  try {
    await prepare(change, work);
    await whileStopped(() => swapIn(folders, save && (() => save(work))));
  } finally {
    await removeFolder(work);
  }
};
