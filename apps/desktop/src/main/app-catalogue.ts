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

export interface AppCatalogue {
  /** Empty while the apps directory is missing, so no app looks deleted. */
  readonly list: () => readonly AppSummary[];
  /** Looks at the disk now. */
  readonly refresh: () => Promise<void>;
}

/** Every app Offtab knows about. It only reads: finding an app never runs it. */
export const createAppCatalogue = ({
  appsDirectory,
  installedApps,
  logger,
}: CatalogueDeps): AppCatalogue => {
  const scan = createAppScanner();
  let scanned: readonly ScannedApp[] | undefined;
  let lastLogged = '[]';

  const list = (): readonly AppSummary[] =>
    scanned ? summariseApps(scanned, installedApps.getAll()) : [];

  const logChanges = (): void => {
    const apps = list().map(({ folder, state }) => ({ folder, state }));
    const text = JSON.stringify(apps);
    if (text === lastLogged) return;
    lastLogged = text;
    logger.info('Apps changed', { apps });
  };

  const refresh = async (): Promise<void> => {
    const { state, path } = await appsDirectory.getStatus();
    scanned = state === 'ready' ? await scan(path) : undefined;
    for (const [name, app] of findRenamedApps(scanned ?? [], installedApps.getAll())) {
      installedApps.set(name, app);
    }
    logChanges();
  };

  return { list, refresh };
};

/**
 * Refreshes the catalogue for as long as Offtab runs. It looks at the disk on a timer instead of
 * using `fs.watch`, which misses an `app.json` that arrives after its folder, and can stop
 * people deleting folders on Windows.
 */
export const keepRefreshing = async (catalogue: AppCatalogue, logger: Logger): Promise<void> => {
  let lastFailure: string | undefined;

  const refresh = async (): Promise<void> => {
    try {
      await catalogue.refresh();
      lastFailure = undefined;
    } catch (error) {
      if (String(error) !== lastFailure) logger.error('Couldn’t look for apps', error);
      lastFailure = String(error);
    }
    setTimeout(() => void refresh(), SCAN_INTERVAL_MS);
  };
  await refresh();
};
