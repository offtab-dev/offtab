import { realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { OfftabError } from '../shared/errors';
import type { UsableApp } from './app-catalogue';
import type { AppLog, OpenAppLog } from './app-log';
import { checkReplaceable, readBuiltStamp, replaceOutputs } from './build-output';
import type { BuiltOutput } from './build-output';
import { createPathCheck } from './build-path-check';
import { planBuild } from './build-plan';
import type { OutputPlan } from './build-plan';
import { problemsIn, summariseProblems } from './build-problems';
import { buildBackend, buildPages } from './build-scripts';
import type { BuildDeps } from './build-scripts';
import { buildStyles } from './build-styles';
import type { Esbuild } from './esbuild-program';
import { listFiles, stampFiles } from './file-stamp';
import type { Logger } from './logger';
import { createTurns } from './turns';

const SOURCE_FOLDERS = ['src', 'public'];
const SOURCE_FILES = ['app.json', 'package.json', 'tsconfig.json'];

interface AppBuilderDeps {
  readonly loadEsbuild: () => Promise<Esbuild>;
  readonly openLog: OpenAppLog;
  /** Offtab's version. A new one may build apps differently. */
  readonly version: string;
  readonly logger: Logger;
}

export interface AppBuilder {
  /** Builds an app from its source, if Offtab is the one that builds it. */
  readonly build: (app: UsableApp) => Promise<void>;
  /** Builds the apps whose source changed since the last build. Never throws. */
  readonly buildChanged: (apps: readonly UsableApp[]) => Promise<void>;
}

const buildOutput = async (plan: OutputPlan, deps: BuildDeps): Promise<BuiltOutput> => {
  const { name } = plan;
  if (name === 'backend') return { name, files: await buildBackend(plan, deps) };
  const { files, sources } = await buildPages(plan, deps);
  return { name, files: [...files, ...(await buildStyles(sources, deps))] };
};

const stampSources = async (folder: string, version: string): Promise<string> => {
  const paths = [...SOURCE_FILES];
  for (const name of SOURCE_FOLDERS) {
    const inside = (await listFiles(join(folder, name))) ?? [];
    paths.push(...inside.map((path) => join(name, path)));
  }
  return `${version} ${await stampFiles(folder, paths)}`;
};

const buildAll = async (
  plans: readonly OutputPlan[],
  { path }: UsableApp,
  { loadEsbuild, version }: Pick<AppBuilderDeps, 'loadEsbuild' | 'version'>,
): Promise<void> => {
  const folder = await realpath(path);
  for (const { name } of plans) await checkReplaceable(folder, name);
  // Before the build, so an edit made during it counts as a change.
  const stamp = await stampSources(folder, version);
  const checkPath = await createPathCheck(folder);
  const deps = { esbuild: await loadEsbuild(), checkPath, folder };
  const builds = plans.map((plan) => buildOutput(plan, deps));
  // If one fails, the others may still be reading files, which Windows then won't replace.
  await Promise.allSettled(builds);
  const outputs = await Promise.all(builds);
  await replaceOutputs(folder, outputs, stamp, checkPath);
};

const writeLog = (log: AppLog, lines: readonly string[]): void => {
  for (const line of lines) log.note('build', line);
  log.close();
};

const hasChanged = async (app: UsableApp, version: string): Promise<boolean> => {
  const plans = await planBuild(app);
  if (plans.length === 0) return false;
  const stamp = await stampSources(app.path, version);
  const built = await Promise.all(plans.map(({ name }) => readBuiltStamp(app.path, name)));
  return built.some((each) => each !== stamp);
};

/** Builds apps written in TypeScript, JSX or Tailwind. It never runs their code. */
export const createAppBuilder = ({
  loadEsbuild,
  openLog,
  version,
  logger,
}: AppBuilderDeps): AppBuilder => {
  const inTurn = createTurns();

  const build = (app: UsableApp): Promise<void> => {
    const { name } = app.manifest;
    return inTurn(name, async () => {
      try {
        const plans = await planBuild(app);
        if (plans.length === 0) return;
        await buildAll(plans, app, { loadEsbuild, version });
        writeLog(openLog(name), ['done']);
      } catch (error) {
        const problems = problemsIn(error);
        writeLog(openLog(name), problems);
        const message = summariseProblems(name, problems);
        throw new OfftabError('APP_BUILD_FAILED', message, { cause: error });
      }
    });
  };

  const buildIfChanged = async (app: UsableApp): Promise<void> => {
    try {
      if (await hasChanged(app, version)) await build(app);
    } catch (error) {
      logger.warn("Couldn't build an app", { app: app.manifest.name, error });
    }
  };

  return {
    build,
    buildChanged: async (apps) => {
      await Promise.all(apps.map(buildIfChanged));
    },
  };
};
