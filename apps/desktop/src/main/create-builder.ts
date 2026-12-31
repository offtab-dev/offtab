import { app } from 'electron';
import type { AppBackends } from './app-backends';
import { createAppBuilder } from './app-builder';
import type { AppBuilder } from './app-builder';
import type { OpenAppLog } from './app-log';
import { createAppPackages } from './app-packages';
import type { CommandRunner } from './command-runner';
import { loadEsbuild } from './esbuild-program';
import { installAndBuild } from './install-and-build';
import type { Logger } from './logger';
import type { NodeSetting } from './node-setting';
import { pnpmFile } from './resources';

/** Tests use their own registry. */
const testNpmUrl = app.isPackaged ? undefined : process.env.OFFTAB_TEST_NPM_URL;
const NPM_URL = testNpmUrl ?? 'https://registry.npmjs.org';

interface BuilderDeps {
  readonly commands: CommandRunner;
  readonly backends: AppBackends;
  readonly nodeSetting: Pick<NodeSetting, 'getNode' | 'getProgramPath'>;
  readonly openLog: OpenAppLog;
  readonly logFileOf: (appName: string) => string;
  readonly logger: Logger;
}

/** What installs apps' packages and builds them. */
export const createBuilder = (deps: BuilderDeps): AppBuilder => {
  const { commands, backends, nodeSetting, openLog, logFileOf, logger } = deps;
  const packages = createAppPackages({
    commands,
    logFileOf,
    getNode: nodeSetting.getNode,
    getProgramPath: nodeSetting.getProgramPath,
    npmUrl: NPM_URL,
    pnpmFile: pnpmFile(),
    isAllowedToRun: (name) => backends.isAllowed(name),
    whileStopped: (name, action) => backends.whileStopped(name, action),
  });
  const builder = createAppBuilder({ loadEsbuild, openLog, version: app.getVersion(), logger });
  return installAndBuild({ builder, packages, backends, openLog, logger });
};
