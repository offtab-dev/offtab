import type { AppCatalogue, UsableApp } from './app-catalogue';
import type { Backends } from './backends';
import type { InstalledApps } from './installed-apps';
import type { Logger } from './logger';

interface AppBackendsDeps {
  readonly backends: Pick<Backends, 'names' | 'run' | 'stop'>;
  readonly catalogue: Pick<AppCatalogue, 'find' | 'list'>;
  readonly installedApps: Pick<InstalledApps, 'getAll'>;
  readonly logger: Logger;
}

/** Runs the backends of the apps that are on. */
export interface AppBackends {
  /** Starts and stops backends to match the apps. Call after anything about them may have changed. */
  readonly sync: () => void;
  /** Stops an app's backend, and keeps it stopped until `release`, while its hooks run. */
  readonly hold: (name: string) => Promise<void>;
  readonly release: (name: string) => void;
}

/** Whether the user agreed to an app's backend, which may have been added since the last review. */
const createApprovalCheck = ({
  installedApps,
  logger,
}: Pick<AppBackendsDeps, 'installedApps' | 'logger'>) => {
  /** Apps already warned about, so the log doesn't repeat itself at every scan. */
  const warned = new Set<string>();

  return (name: string): boolean => {
    if (installedApps.getAll().get(name)?.approved?.permissions.backend === true) {
      warned.delete(name);
      return true;
    }
    if (!warned.has(name)) {
      logger.warn("A backend can't run until its app is reviewed. Turn the app off and on.", {
        app: name,
      });
    }
    warned.add(name);
    return false;
  };
};

export const createAppBackends = ({
  backends,
  catalogue,
  installedApps,
  logger,
}: AppBackendsDeps): AppBackends => {
  const held = new Set<string>();
  const isApproved = createApprovalCheck({ installedApps, logger });

  const runOrStop = (name: string, { path, manifest }: UsableApp): void => {
    const { backend: config, version } = manifest;
    if (config && isApproved(name)) backends.run({ name, path, config }, version);
    else void backends.stop(name);
  };

  const sync = (): void => {
    const apps = catalogue.list();
    // The apps directory is missing, which doesn't mean the apps were turned off.
    if (apps.length === 0) return;

    const enabled = new Set(apps.filter(({ isEnabled }) => isEnabled).map(({ name }) => name));
    for (const name of backends.names()) {
      if (!enabled.has(name)) void backends.stop(name);
    }
    for (const name of enabled) {
      // Without a usable app.json, such as during an edit, a backend stays as it is.
      const app = name === null || held.has(name) ? undefined : catalogue.find(name);
      if (app) runOrStop(app.manifest.name, app);
    }
  };

  return {
    sync,
    hold: async (name) => {
      held.add(name);
      await backends.stop(name);
    },
    release: (name) => {
      held.delete(name);
      sync();
    },
  };
};
