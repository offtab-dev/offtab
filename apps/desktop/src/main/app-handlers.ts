import { shell } from 'electron';
import type { AppBackends } from './app-backends';
import type { AppCatalogue } from './app-catalogue';
import type { AppLifecycle } from './app-lifecycle';
import type { Backends } from './backends';
import type { InstalledApps } from './installed-apps';
import type { IpcDispatcher } from './ipc-dispatcher';
import { stampUiFolder } from './ui-stamp';
import { OfftabError } from '../shared/errors';

/** Everything Offtab uses to find, enable and disable apps. */
export interface Apps {
  readonly catalogue: AppCatalogue;
  readonly lifecycle: AppLifecycle;
  readonly installedApps: InstalledApps;
  readonly backends: Pick<Backends, 'connectionTo'>;
  readonly appBackends: AppBackends;
  readonly logFileOf: (appName: string) => string;
}

export const handleApps = (
  dispatcher: IpcDispatcher,
  { catalogue, lifecycle, installedApps }: Apps,
): void => {
  dispatcher.handle('apps.list', () => ({
    apps: [...catalogue.list()],
    wasReset: installedApps.wasReset,
  }));
  dispatcher.handle('apps.rescan', () => catalogue.refresh());
  dispatcher.handle('apps.getReview', ({ name }) => lifecycle.getReview(name));
  dispatcher.handle('apps.getApproval', ({ name }) => lifecycle.getApproval(name));
  dispatcher.handle('apps.enable', ({ name, approval }) => lifecycle.enable(name, approval));
  dispatcher.handle('apps.disable', ({ name }) => lifecycle.disable(name));
  dispatcher.handle('apps.forget', ({ name, shouldKeepData }) =>
    lifecycle.forget(name, shouldKeepData),
  );
  dispatcher.handle('apps.setDevMode', ({ name, isOn }) => {
    const app = installedApps.getAll().get(name);
    if (!app) throw new OfftabError('APP_UNAVAILABLE', 'That app has gone.');
    installedApps.set(name, { ...app, isDevMode: isOn });
  });
  dispatcher.handle('apps.getUiStamp', async ({ name }) => ({
    stamp: await stampUiFolder(catalogue.findEnabledPath(name)),
  }));
  dispatcher.handle('apps.showInFolder', ({ folder }) => {
    const path = catalogue.pathOf(folder);
    if (path === undefined) throw new OfftabError('APP_UNAVAILABLE', 'That folder has gone.');
    shell.showItemInFolder(path);
  });
};
