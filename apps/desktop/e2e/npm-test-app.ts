import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { appLogFile, createAppLogs } from '../src/main/app-log';
import { CommandRunner } from '../src/main/command-runner';
import { createAppPackages } from '../src/main/app-packages';
import type { AppPackages } from '../src/main/app-packages';
import type { UsableApp } from '../src/main/app-catalogue';
import { createNpmPackages } from '../src/main/npm-packages';
import type { NpmPackages } from '../src/main/npm-packages';
import { createPackageCommand } from '../src/main/package-command';
import { createPnpm } from '../src/main/pnpm-tool';
import type { AppNode } from '../src/shared/node-status';
import { startNpmRegistry } from './npm-registry';
import type { NpmRegistry } from './npm-registry';

const PNPM = join(createRequire(import.meta.url).resolve('pnpm'), '../bin/pnpm.cjs');

/** The Node that runs the tests, which has npm beside it. */
export const TEST_NODE: AppNode = {
  path: process.execPath,
  version: process.versions.node,
  source: 'computer',
};
/** The same, but it stands in for the one inside Electron, which has no npm. */
export const NODE_WITHOUT_NPM: AppNode = { ...TEST_NODE, source: 'built-in' };

/** What a test can change about the computer and what the user agreed to. */
interface TestSituation {
  node: AppNode;
  isAllowedToRun: boolean;
}

/** An empty app, and what installs its packages from a registry of made-up ones. */
export interface NpmTestApp {
  /** Holds the app's folder, and everything else in the test. */
  readonly folder: string;
  /** Has a Node backend, so its packages are used. */
  readonly app: UsableApp & { readonly name: string };
  readonly situation: TestSituation;
  readonly installer: AppPackages;
  readonly readLog: () => Promise<string>;
  readonly registry: NpmRegistry;
  readonly packages: NpmPackages;
  readonly read: (path: string) => Promise<string>;
  readonly write: (path: string, text: string) => Promise<void>;
  readonly readPackageFile: () => Promise<object>;
  /** Everything about the app's packages, to compare. */
  readonly look: () => Promise<object>;
  readonly close: () => Promise<void>;
}

/** Uses the app at `appPath`, or makes an empty one. */
export const makeNpmTestApp = async (appPath?: string): Promise<NpmTestApp> => {
  const folder = await mkdtemp(join(tmpdir(), "offtab-npm's-"));
  const path = appPath ?? join(folder, 'app');
  await mkdir(path, { recursive: true });
  const registry = await startNpmRegistry();
  const logs = join(folder, 'logs');
  const commands = new CommandRunner(createAppLogs(logs), {
    wrap: (program) => Promise.resolve(program),
  });
  const situation: TestSituation = { node: TEST_NODE, isAllowedToRun: false };
  const getNode = () => Promise.resolve(situation.node);
  const commandDeps = {
    commands,
    logFileOf: (name: string) => appLogFile(logs, name),
    getProgramPath: () => Promise.resolve(process.env.PATH ?? ''),
    npmUrl: registry.url,
  };
  const pnpm = createPnpm(createPackageCommand(commandDeps), PNPM);
  const manifest = manifestSchema.parse({
    name: 'hello',
    version: '1.0.0',
    displayName: 'Hello',
    description: 'Hi.',
    backend: { entryPoint: 'server.js' },
  });
  const read = (file: string): Promise<string> => readFile(join(path, file), 'utf8');

  return {
    folder,
    app: { name: 'hello', folder: 'hello', path, manifest },
    situation,
    installer: createAppPackages({
      ...commandDeps,
      getNode,
      pnpmFile: PNPM,
      isAllowedToRun: () => situation.isAllowedToRun,
      whileStopped: (_name, action) => action(),
    }),
    readLog: () => readFile(appLogFile(logs, 'hello'), 'utf8'),
    registry,
    packages: createNpmPackages({ pnpm, getNode }),
    read,
    write: (file, text) => writeFile(join(path, file), text),
    readPackageFile: async () => JSON.parse(await read('package.json')) as object,
    look: async () => ({
      files: await readdir(path),
      packageFile: await read('package.json'),
      lockfile: await read('pnpm-lock.yaml'),
      modules: (await readdir(join(path, 'node_modules'), { recursive: true })).sort(),
    }),
    close: async () => {
      await commands.stopAll();
      await registry.close();
      await rm(folder, { recursive: true, force: true, maxRetries: 5 });
    },
  };
};

/** Here, `recharts` needs a package that needs another. */
export const publishCharts = async (registry: NpmRegistry, deepest: object = {}): Promise<void> => {
  await registry.publish({ name: 'recharts', dependencies: { middle: '^1.0.0' } });
  await registry.publish({ name: 'middle', dependencies: { '@deep/est': '^1.0.0' } });
  await registry.publish({ name: '@deep/est', ...deepest });
};
