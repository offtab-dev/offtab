import { app } from 'electron';
import type { BrowserWindow } from 'electron';
import { BACKGROUND_COLORS } from '../shared/theme';
import { handleAppCalls } from './app-call-handlers';
import { handleApps } from './app-handlers';
import { handleBackends } from './backend-handlers';
import type { Apps } from './app-handlers';
import { APP_DATA_DIR, APP_SECRETS_DIR } from './app-data';
import { createAppSecrets } from './app-secrets';
import type { AppStateStore } from './app-state';
import { createAppStorage } from './app-storage';
import type { AppsDirectory } from './apps-directory';
import { handleAppsDirectory } from './apps-directory-handlers';
import { createBadges } from './badges';
import { IpcDispatcher } from './ipc-dispatcher';
import { showKeyringHintOnce } from './keyring-hint';
import type { Logger } from './logger';
import { handleNotifications } from './notification-handlers';
import type { NotificationStore } from './notification-store';
import type { Notifier } from './notifier';
import { secretCipher } from './secret-cipher';
import { handleStorage } from './storage-handlers';

interface HandlerDeps {
  readonly apps: Apps;
  readonly appsDirectory: AppsDirectory;
  readonly notifications: NotificationStore;
  readonly notifier: Notifier;
  readonly store: AppStateStore;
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

const handleUi = (dispatcher: IpcDispatcher, store: AppStateStore, window: BrowserWindow): void => {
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
    window.setBackgroundColor(BACKGROUND_COLORS[theme]);
  });
};

export const createDispatcher = ({
  apps,
  appsDirectory,
  notifications,
  notifier,
  store,
  window,
  logger,
}: HandlerDeps): IpcDispatcher => {
  const dispatcher = new IpcDispatcher(({ channel, code, caller, cause }) => {
    const details = { channel, code, caller, cause };
    if (code === 'INTERNAL_ERROR') logger.error('IPC call failed', details);
    else logger.warn('IPC call rejected', details);
  });
  dispatcher.handle('app.getInfo', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }));

  const badges = createBadges(apps.catalogue);
  handleApps(dispatcher, apps, badges);
  const storage = createAppStorage({ catalogue: apps.catalogue, dataRoot: APP_DATA_DIR });
  const secrets = createAppSecrets({
    cipher: secretCipher,
    secretsRoot: APP_SECRETS_DIR,
    onWeakSecret: () => {
      showKeyringHintOnce(store);
    },
  });
  handleAppCalls(dispatcher, { badges, notifications, notifier, secrets, storage });
  handleStorage(dispatcher, { storage, secrets, catalogue: apps.catalogue });
  handleBackends(dispatcher, apps);
  handleAppsDirectory(dispatcher, appsDirectory, window);
  handleWindow(dispatcher, window);
  handleNotifications(dispatcher, notifications, notifier);

  handleUi(dispatcher, store, window);
  return dispatcher;
};
