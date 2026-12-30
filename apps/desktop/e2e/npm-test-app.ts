import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appLogFile, createAppLogs } from '../src/main/app-log';
import { CommandRunner } from '../src/main/command-runner';
import { createNpmPackages } from '../src/main/npm-packages';
import type { NpmPackages } from '../src/main/npm-packages';
import { createPnpmRunner } from '../src/main/pnpm-runner';
import { startNpmRegistry } from './npm-registry';
import type { NpmRegistry } from './npm-registry';

const PNPM = join(createRequire(import.meta.url).resolve('pnpm'), '../bin/pnpm.cjs');

/** An empty app, and what installs its packages from a registry of made-up ones. */
export interface NpmTestApp {
  /** Holds the app's folder, and everything else in the test. */
  readonly folder: string;
  readonly app: { readonly name: string; readonly path: string };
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
  const runPnpm = createPnpmRunner({
    commands,
    logFileOf: (name) => appLogFile(logs, name),
    pnpmFile: PNPM,
    electronPath: process.execPath,
    npmUrl: registry.url,
  });
  const read = (file: string): Promise<string> => readFile(join(path, file), 'utf8');

  return {
    folder,
    app: { name: 'hello', path },
    registry,
    packages: createNpmPackages({ runPnpm }),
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
