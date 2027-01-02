import { app } from 'electron';
import type { BrowserWindow } from 'electron';
import { handleAppCalls } from './app-call-handlers';
import { handleApps } from './app-handlers';
import { handleBackends } from './backend-handlers';
import type { Apps } from './app-handlers';
import { APP_DATA_DIR, APP_SECRETS_DIR } from './app-data';
import { createAppFetch } from './app-fetch';
import { createHostCheck, createPermissionCheck } from './app-permissions';
import { createAppSecrets } from './app-secrets';
import type { AppSecrets } from './app-secrets';
import type { AppStateStore } from './app-state';
import { createAppStorage } from './app-storage';
import type { AppsDirectory } from './apps-directory';
import { createBadges } from './badges';
import { changeAppsDirectory } from './change-apps-directory';
import { handleFolders } from './folder-handlers';
import { IpcDispatcher } from './ipc-dispatcher';
import type { AccessCheck } from './ipc-dispatcher';
import { showKeyringHintOnce } from './keyring-hint';
import type { Logger } from './logger';
import { createNewApps } from './new-app';
import { handleNetwork } from './network-handlers';
import { handleNode } from './node-handlers';
import { handleNotifications } from './notification-handlers';
import type { NotificationStore } from './notification-store';
import type { Notifier } from './notifier';
import { examplesFolder, starterTemplate } from './resources';
import { handleSandbox } from './sandbox-handlers';
import { secretCipher } from './secret-cipher';
import { sendRequest } from './send-request';
import { handleStorage } from './storage-handlers';
import { handleUpdates } from './update-handlers';
import type { Updater } from './updater';
import { applyTheme } from './window-theme';

interface HandlerDeps {
  readonly apps: Apps;
  readonly appsDirectory: AppsDirectory;
  readonly notifications: NotificationStore;
  readonly notifier: Notifier;
  readonly store: AppStateStore;
  readonly updater: Updater;
  readonly window: BrowserWindow;
  readonly logger: Logger;
}

const handleWindow = (dispatcher: IpcDispatcher, window: BrowserWindow): void => {
  dispatcher.handle('window.minimize', () => {
    window.minimize();
  });
  dispatcher.handle('window.toggleMaximize', () => {
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });
  // Goes through the window's close handler, which hides it to the tray.
  dispatcher.handle('window.close', () => {
    window.close();
  });
  dispatcher.handle('window.getState', () => ({ isMaximized: window.isMaximized() }));
};

const handleUi = (dispatcher: IpcDispatcher, store: AppStateStore): void => {
  dispatcher.handle('ui.getState', () => {
    const { sidebarCollapsed, theme, isDoNotDisturb } = store.get();
    return { sidebarCollapsed, theme, isDoNotDisturb };
  });
  dispatcher.handle('ui.setSidebarCollapsed', ({ collapsed }) => {
    store.update({ sidebarCollapsed: collapsed });
  });
  dispatcher.handle('ui.setDoNotDisturb', ({ isOn }) => {
    store.update({ isDoNotDisturb: isOn });
  });
  dispatcher.handle('ui.setTheme', ({ theme }) => {
    store.update({ theme });
    applyTheme(theme);
  });
};

const createLoggingDispatcher = (checkAccess: AccessCheck, logger: Logger): IpcDispatcher =>
  new IpcDispatcher(checkAccess, ({ channel, code, caller, cause }) => {
    const details = { channel, code, caller, cause };
    if (code === 'INTERNAL_ERROR') logger.error('IPC call failed', details);
    else logger.warn('IPC call rejected', details);
  });

const handleAppInfo = (dispatcher: IpcDispatcher): void => {
  dispatcher.handle('app.getInfo', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }));
};

const createSecrets = (store: AppStateStore): AppSecrets =>
  createAppSecrets({
    cipher: secretCipher,
    secretsRoot: APP_SECRETS_DIR,
    onWeakSecret: () => {
      showKeyringHintOnce(store);
    },
  });

export const createDispatcher = ({
  apps,
  appsDirectory,
  notifications,
  notifier,
  store,
  updater,
  window,
  logger,
}: HandlerDeps): IpcDispatcher => {
  const permissionDeps = { ...apps, findPending: apps.lifecycle.findPending };
  const dispatcher = createLoggingDispatcher(createPermissionCheck(permissionDeps), logger);
  handleAppInfo(dispatcher);
  const badges = createBadges(apps.catalogue);
  const sources = { template: starterTemplate(), examples: examplesFolder() };
  const newApps = createNewApps({ appsDirectory, ...apps, ...sources });
  handleApps(dispatcher, { apps, newApps, badges });
  const storage = createAppStorage({ catalogue: apps.catalogue, dataRoot: APP_DATA_DIR });
  const secrets = createSecrets(store);
  handleAppCalls(dispatcher, { badges, notifications, notifier, secrets, storage });
  handleStorage(dispatcher, { storage, secrets, catalogue: apps.catalogue });
  const checkHost = createHostCheck(permissionDeps);
  const appFetch = createAppFetch({ checkHost, send: sendRequest });
  handleNetwork(dispatcher, { appFetch, catalogue: apps.catalogue });
  handleBackends(dispatcher, apps);
  handleSandbox(dispatcher, apps.sandbox, store);
  handleNode(dispatcher, apps.nodeSetting, window);
  handleFolders(dispatcher, {
    appsDirectory,
    changeAppsDirectory: (path) => changeAppsDirectory(path, { appsDirectory, badges, ...apps }),
    window,
  });
  handleWindow(dispatcher, window);
  handleNotifications(dispatcher, notifications, notifier, store);
  handleUi(dispatcher, store);
  handleUpdates(dispatcher, updater);
  return dispatcher;
};
