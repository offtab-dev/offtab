import { shell } from 'electron';
import type { AppBackends } from './app-backends';
import type { AppBuilder } from './app-builder';
import type { AppCatalogue } from './app-catalogue';
import type { AppLifecycle } from './app-lifecycle';
import type { OpenAppLog } from './app-log';
import type { Backends } from './backends';
import type { Badges } from './badges';
import { listExamples } from './examples';
import type { InstalledApps } from './installed-apps';
import type { IpcDispatcher } from './ipc-dispatcher';
import type { NewApps } from './new-app';
import type { NodeSetting } from './node-setting';
import { examplesFolder } from './resources';
import type { Sandbox } from './sandbox';
import type { AppProcesses } from './stop-apps';
import { stampUiFolder } from './ui-stamp';
import { OfftabError } from '../shared/errors';

/** Everything Offtab uses to find, enable and disable apps. */
export interface Apps {
  readonly catalogue: AppCatalogue;
  readonly lifecycle: AppLifecycle;
  readonly installedApps: InstalledApps;
  readonly backends: Pick<Backends, 'connectionTo'>;
  readonly appBackends: AppBackends;
  readonly builder: AppBuilder;
  readonly openLog: OpenAppLog;
  readonly logFileOf: (appName: string) => string;
  readonly sandbox: Pick<Sandbox, 'isAvailable'>;
  readonly nodeSetting: NodeSetting;
  readonly processes: AppProcesses;
}

const handleApprovals = (dispatcher: IpcDispatcher, lifecycle: AppLifecycle): void => {
  dispatcher.handle('apps.getReview', ({ name }) => lifecycle.getReview(name));
  dispatcher.handle('apps.getApproval', ({ name }) => lifecycle.getApproval(name));
  dispatcher.handle('apps.setPermission', ({ name, permission, isAllowed }) => {
    lifecycle.setPermission(name, permission, isAllowed);
  });
};

const handleRestart = (
  dispatcher: IpcDispatcher,
  { catalogue, lifecycle, installedApps, appBackends, builder, openLog }: Apps,
): void => {
  dispatcher.handle('apps.restart', async ({ name }) => {
    await catalogue.refresh();
    const app = catalogue.find(name);
    // Before anything stops, so the app keeps running if this fails.
    if (app && installedApps.getAll().get(name)?.isEnabled) await builder.build(app);
    // First, so a new version's backend waits for onUpdate.
    void lifecycle.updateChanged();
    appBackends.restart(name);
    const log = openLog(name);
    log.note('app', 'restarted');
    log.close();
  });
};

const handleExamples = (dispatcher: IpcDispatcher, { addExample }: NewApps): void => {
  dispatcher.handle('examples.list', async () => ({
    examples: await listExamples(examplesFolder()),
  }));
  dispatcher.handle('examples.add', ({ name }) => addExample(name));
};

interface AppHandlerDeps {
  readonly apps: Apps;
  readonly newApps: NewApps;
  readonly badges: Badges;
}

export const handleApps = (
  dispatcher: IpcDispatcher,
  { apps, newApps, badges }: AppHandlerDeps,
): void => {
  const { catalogue, lifecycle, installedApps } = apps;
  dispatcher.handle('apps.list', () => ({
    apps: [...catalogue.list()],
    wasReset: installedApps.wasReset,
  }));
  dispatcher.handle('apps.create', ({ displayName }) => newApps.addApp(displayName));
  handleExamples(dispatcher, newApps);
  dispatcher.handle('apps.rescan', () => catalogue.refresh());
  handleApprovals(dispatcher, lifecycle);
  handleRestart(dispatcher, apps);
  dispatcher.handle('apps.enable', ({ name, approval }) => lifecycle.enable(name, approval));
  dispatcher.handle('apps.disable', async ({ name }) => {
    await lifecycle.disable(name);
    badges.clear(name);
  });
  dispatcher.handle('apps.forget', async ({ name, shouldKeepData }) => {
    await lifecycle.forget(name, shouldKeepData);
    badges.clear(name);
  });
  dispatcher.handle('badges.list', () => ({ badges: Object.fromEntries(badges.getAll()) }));
  dispatcher.handle('badges.set', ({ name, badge }) => {
    badges.set(name, badge);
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
