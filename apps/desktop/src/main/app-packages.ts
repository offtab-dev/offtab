import { existsSync } from 'node:fs';
import type { AppNode } from '../shared/node-status';
import type { UsableApp } from './app-catalogue';
import { backendTypeOf } from './backend-command';
import { planBuild } from './build-plan';
import { removeFolder } from './folder-swap';
import { createNpm, findNpm } from './npm-tool';
import { dependenciesOf, PNPM_LOCKFILE } from './npm-project';
import type { NpmProject } from './npm-project';
import { createPackageCommand } from './package-command';
import type { PackageCommandDeps } from './package-command';
import { hasCompiledPackages, kindOfNode, readMarker } from './package-marker';
import type { PackageTool } from './package-tool';
import { createPnpm } from './pnpm-tool';
import { foldersIn, openNpmProject, replacePackages, wantedBy } from './replace-packages';
import { createTurns } from './turns';

interface AppPackagesDeps extends PackageCommandDeps {
  readonly getNode: () => Promise<AppNode>;
  readonly pnpmFile: string;
  /** Whether the user lets an app run programs, and so its packages' install scripts. */
  readonly isAllowedToRun: (appName: string) => boolean;
  /** Runs `action` while nothing uses the app's packages. Windows can't replace a file in use. */
  readonly whileStopped: (appName: string, action: () => Promise<void>) => Promise<void>;
}

/** Installs the packages in the `dependencies` of apps' `package.json`. */
export interface AppPackages {
  readonly isOutdated: (app: UsableApp) => Promise<boolean>;
  /** Does nothing if they're up to date, or if the user installs them. */
  readonly install: (app: UsableApp) => Promise<void>;
}

/** An app that comes built, with no backend, never reads its packages. */
const usesPackages = async (app: UsableApp): Promise<boolean> => {
  const { backend } = app.manifest;
  if (backend && backendTypeOf(backend) === 'node') return true;
  try {
    return (await planBuild(app)).length > 0;
  } catch {
    // The build finds the same problem, and explains it.
    return false;
  }
};

const canRunScripts = ({ manifest }: UsableApp, { isAllowedToRun }: AppPackagesDeps): boolean =>
  manifest.backend !== undefined && isAllowedToRun(manifest.name);

const isUpToDate = async (
  app: UsableApp,
  project: NpmProject,
  deps: AppPackagesDeps,
): Promise<boolean> => {
  const { current } = foldersIn(project.folder);
  const dependencies = dependenciesOf(project);
  if (Object.keys(dependencies).length === 0) return !existsSync(current);
  const marker = await readMarker(current);
  if (marker?.wanted !== wantedBy(dependencies, project.lockfiles)) return false;
  if (canRunScripts(app, deps) && !marker.couldRunScripts) return false;
  // Asked last, as Offtab may still be looking for a Node and its window waits for this.
  if (!(await hasCompiledPackages(current))) return true;
  return marker.node === kindOfNode(await deps.getNode());
};

/** The app's npm files, if its packages need installing. */
const findOutdated = async (
  app: UsableApp,
  deps: AppPackagesDeps,
): Promise<NpmProject | undefined> => {
  if (!(await usesPackages(app))) return undefined;
  const project = await openNpmProject(app.path);
  if (project.isManagedByUser || (await isUpToDate(app, project, deps))) return undefined;
  return project;
};

/** The one that the app's lockfile is for. Otherwise npm, if the computer has it. */
const chooseTool = async (
  { lockfiles }: NpmProject,
  node: AppNode,
  deps: AppPackagesDeps,
): Promise<PackageTool> => {
  const runCommand = createPackageCommand(deps);
  const npmFile = await findNpm(node);
  if (lockfiles[PNPM_LOCKFILE] !== undefined || npmFile === undefined) {
    return createPnpm(runCommand, deps.pnpmFile);
  }
  return createNpm(runCommand, npmFile, deps.npmUrl);
};

const install = async (app: UsableApp, deps: AppPackagesDeps): Promise<void> => {
  const { name } = app.manifest;
  const project = await findOutdated(app, deps);
  if (!project) return;
  const dependencies = dependenciesOf(project);
  if (Object.keys(dependencies).length === 0) {
    await deps.whileStopped(name, () => removeFolder(foldersIn(project.folder).current));
    return;
  }
  const node = await deps.getNode();
  await replacePackages({
    appName: name,
    project,
    dependencies,
    node,
    tool: await chooseTool(project, node, deps),
    canRunScripts: canRunScripts(app, deps),
    whileStopped: (swap) => deps.whileStopped(name, swap),
  });
};

export const createAppPackages = (deps: AppPackagesDeps): AppPackages => {
  const inTurn = createTurns();
  return {
    isOutdated: (app) =>
      inTurn(app.manifest.name, async () => (await findOutdated(app, deps)) !== undefined),
    install: (app) => inTurn(app.manifest.name, () => install(app, deps)),
  };
};
