import type { AppBackends } from './app-backends';
import type { AppBuilder } from './app-builder';
import type { UsableApp } from './app-catalogue';
import type { OpenAppLog } from './app-log';
import type { AppPackages } from './app-packages';
import type { Logger } from './logger';

interface InstallAndBuildDeps {
  readonly builder: AppBuilder;
  readonly packages: AppPackages;
  readonly backends: Pick<AppBackends, 'whileStopped'>;
  readonly openLog: OpenAppLog;
  readonly logger: Pick<Logger, 'warn'>;
}

const build = async (
  app: UsableApp,
  { builder, packages, openLog }: InstallAndBuildDeps,
): Promise<void> => {
  try {
    await packages.install(app);
  } catch (error) {
    const log = openLog(app.manifest.name);
    log.note('packages', String(error));
    log.close();
    throw error;
  }
  await builder.build(app);
};

const isOutdated = async (
  app: UsableApp,
  { packages, logger }: InstallAndBuildDeps,
): Promise<boolean> => {
  try {
    return await packages.isOutdated(app);
  } catch (error) {
    logger.warn("Couldn't check an app's packages", { app: app.manifest.name, error });
    return false;
  }
};

/** If the packages can't be installed, such as without the internet, the app keeps its old ones. */
const update = async (app: UsableApp, deps: InstallAndBuildDeps): Promise<void> => {
  try {
    await build(app, deps);
  } catch (error) {
    deps.logger.warn("Couldn't update an app's packages", { app: app.manifest.name, error });
    await deps.builder.buildChanged([app]);
  }
};

/** Makes a builder that installs an app's packages first. */
export const installAndBuild = (deps: InstallAndBuildDeps): AppBuilder => ({
  build: (app) => build(app, deps),
  buildChanged: async (apps) => {
    const results = await Promise.all(apps.map((app) => isOutdated(app, deps)));
    // Not awaited: an install can take minutes, and Offtab's window waits for this.
    for (const app of apps.filter((_, index) => results[index])) {
      void deps.backends.whileStopped(app.manifest.name, () => update(app, deps));
    }
    await deps.builder.buildChanged(apps.filter((_, index) => !results[index]));
  },
});
