import { rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AppNode } from '../shared/node-status';
import { OfftabError } from '../shared/errors';
import { readJsonObject } from './json-file';
import { dependenciesOf, NPM_LOCKFILE, PACKAGE_FILE, PNPM_LOCKFILE } from './npm-project';
import type { NpmProject } from './npm-project';
import type { PackageTool } from './package-tool';
import { openNpmProject, replacePackages, toJson } from './replace-packages';
import { createTurns } from './turns';

interface PackagesApp {
  readonly name: string;
  readonly path: string;
}

/** Changes which npm packages an app uses. If anything fails, the app keeps the ones it had. */
export interface NpmPackages {
  /** Adds a package, in its newest version that's old enough. */
  readonly add: (app: PackagesApp, name: string) => Promise<void>;
  readonly remove: (app: PackagesApp, name: string) => Promise<void>;
}

interface NpmPackagesDeps {
  readonly pnpm: PackageTool;
  readonly getNode: () => Promise<AppNode>;
}

/** Saves the new versions in the app, each file in one step. */
const saveVersions = async ({ folder, file }: NpmProject, work: string): Promise<void> => {
  const { dependencies = {} } = await readJsonObject(join(work, PACKAGE_FILE));
  await writeFile(join(work, PACKAGE_FILE), toJson({ ...file, dependencies }));
  await rename(join(work, PNPM_LOCKFILE), join(folder, PNPM_LOCKFILE));
  await rename(join(work, PACKAGE_FILE), join(folder, PACKAGE_FILE));
};

const openProject = async (path: string): Promise<NpmProject> => {
  const project = await openNpmProject(path);
  if (!project.isManagedByUser && project.lockfiles[NPM_LOCKFILE] === undefined) return project;
  throw new OfftabError(
    'PACKAGES_MANAGED_ELSEWHERE',
    "This app's packages were installed outside Offtab, so Offtab leaves them alone.",
  );
};

export const createNpmPackages = ({ pnpm, getNode }: NpmPackagesDeps): NpmPackages => {
  const inTurn = createTurns();
  const changeIn = async (appName: string, project: NpmProject) => ({
    appName,
    project,
    tool: pnpm,
    node: await getNode(),
    canRunScripts: false,
    save: (work: string) => saveVersions(project, work),
  });

  return {
    add: ({ name: appName, path }, name) =>
      inTurn(appName, async () => {
        const project = await openProject(path);
        await replacePackages({
          ...(await changeIn(appName, project)),
          dependencies: dependenciesOf(project),
          resolveArgs: ['add', `${name}@latest`, '--save-exact'],
        });
      }),
    remove: ({ name: appName, path }, name) =>
      inTurn(appName, async () => {
        const project = await openProject(path);
        const current = Object.entries(dependenciesOf(project));
        const dependencies = Object.fromEntries(current.filter(([other]) => other !== name));
        if (Object.keys(dependencies).length === current.length) return;
        await replacePackages({ ...(await changeIn(appName, project)), dependencies });
      }),
  };
};
