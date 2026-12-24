import { join } from 'node:path';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import type { AppSummary } from '../shared/app-summary';
import type { AppsDirectory } from './apps-directory';
import { createAppScanner } from './app-scanner';
import type { ScannedApp } from './app-scanner';
import { findRenamedApps, summariseApps } from './app-summaries';
import type { InstalledApps } from './installed-apps';
import type { Logger } from './logger';

const SCAN_INTERVAL_MS = 1500;

interface CatalogueDeps {
  readonly appsDirectory: Pick<AppsDirectory, 'getStatus'>;
  readonly installedApps: InstalledApps;
  readonly logger: Logger;
}

export interface UsableApp {
  readonly folder: string;
  /** The folder's full path. */
  readonly path: string;
  readonly manifest: Manifest;
}

export interface AppCatalogue {
  /** An app that's safe to run: present, valid and with a name no other folder uses. */
  readonly find: (name: string) => UsableApp | undefined;
  /** Empty while the apps directory is missing, so no app looks deleted. */
  readonly list: () => readonly AppSummary[];
  /** The full path of an app's folder, if the last look at the disk found it. */
  readonly pathOf: (folder: string) => string | undefined;
  /** The full path of an enabled app's folder, even while its `app.json` is broken. */
  readonly findEnabledPath: (name: string) => string | undefined;
  /** Looks at the disk now. */
  readonly refresh: () => Promise<void>;
}

const findUsable = (
  scanned: readonly ScannedApp[],
  directory: string,
  name: string,
): UsableApp | undefined => {
  const [app, ...others] = scanned.filter(
    ({ result }) => result.ok && result.manifest.name === name,
  );
  if (!app?.result.ok || others.length > 0) return undefined;
  const { folder, result } = app;
  return { folder, path: join(directory, folder), manifest: result.manifest };
};

/** Every app Offtab knows about. It only reads: finding an app never runs it. */
export const createAppCatalogue = ({
  appsDirectory,
  installedApps,
  logger,
}: CatalogueDeps): AppCatalogue => {
  const scan = createAppScanner();
  let scanned: readonly ScannedApp[] | undefined;
  let directory = '';
  let lastLogged = '[]';

  const list = (): readonly AppSummary[] =>
    scanned ? summariseApps(scanned, installedApps.getAll(), directory) : [];

  const pathOf = (folder: string): string | undefined =>
    scanned?.some((app) => app.folder === folder) ? join(directory, folder) : undefined;

  const findEnabledPath = (name: string): string | undefined => {
    const app = list().find((each) => each.name === name && each.isEnabled);
    return app && pathOf(app.folder);
  };

  const logChanges = (): void => {
    const apps = list().map(({ folder, state }) => ({ folder, state }));
    const text = JSON.stringify(apps);
    if (text === lastLogged) return;
    lastLogged = text;
    logger.info('Apps changed', { apps });
  };

  const refresh = async (): Promise<void> => {
    const { state, path } = await appsDirectory.getStatus();
    directory = path;
    scanned = state === 'ready' ? await scan(path) : undefined;
    for (const [name, app] of findRenamedApps(scanned ?? [], installedApps.getAll())) {
      installedApps.set(name, app);
    }
    logChanges();
  };

  const find = (name: string) => findUsable(scanned ?? [], directory, name);
  return { find, findEnabledPath, list, pathOf, refresh };
};

/**
 * Looks for apps for as long as Offtab runs. It looks at the disk on a timer instead of
 * using `fs.watch`, which misses an `app.json` that arrives after its folder, and can stop
 * people deleting folders on Windows.
 */
export const keepRefreshing = async (
  lookForApps: () => Promise<void>,
  logger: Logger,
): Promise<void> => {
  let lastFailure: string | undefined;

  const refresh = async (): Promise<void> => {
    try {
      await lookForApps();
      lastFailure = undefined;
    } catch (error) {
      if (String(error) !== lastFailure) logger.error("Couldn't look for apps", error);
      lastFailure = String(error);
    }
    setTimeout(() => void refresh(), SCAN_INTERVAL_MS);
  };
  await refresh();
};
