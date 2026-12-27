import type { AppBackends } from './app-backends';
import type { AppCatalogue } from './app-catalogue';
import type { AppLifecycle } from './app-lifecycle';
import { createAppScanner } from './app-scanner';
import { findMissingApps } from './app-summaries';
import type { AppsDirectory } from './apps-directory';
import type { Badges } from './badges';
import type { InstalledApps } from './installed-apps';

interface ChangeDeps {
  readonly appsDirectory: AppsDirectory;
  readonly appBackends: Pick<AppBackends, 'sync'>;
  readonly badges: Pick<Badges, 'clear'>;
  readonly catalogue: Pick<AppCatalogue, 'refresh'>;
  readonly installedApps: Pick<InstalledApps, 'getAll'>;
  readonly lifecycle: Pick<AppLifecycle, 'uninstallAll'>;
}

/**
 * Changes the apps directory. Apps that are in the new one too stay as they are. Offtab forgets the
 * rest, and keeps their data.
 */
export const changeAppsDirectory = async (
  path: string,
  { appsDirectory, appBackends, badges, catalogue, installedApps, lifecycle }: ChangeDeps,
): Promise<void> => {
  const folder = await appsDirectory.prepare(path);
  const current = await appsDirectory.getStatus();
  if (folder !== current.path) {
    const found = (await createAppScanner()(folder)) ?? [];
    const leaving = findMissingApps(found, installedApps.getAll()).map(([name]) => name);
    // Before the change, because their hooks are in the old directory.
    await lifecycle.uninstallAll(leaving, true);
    leaving.forEach(badges.clear);
  }
  await appsDirectory.choose(folder);
  await catalogue.refresh();
  appBackends.sync();
};
