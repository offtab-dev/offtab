import { app } from 'electron';
import type { BrowserWindow } from 'electron';
import { BACKGROUND_COLORS } from '../shared/theme';
import { handleApps } from './app-handlers';
import { handleBackends } from './backend-handlers';
import type { Apps } from './app-handlers';
import type { AppStateStore } from './app-state';
import type { AppsDirectory } from './apps-directory';
import { handleAppsDirectory } from './apps-directory-handlers';
import { IpcDispatcher } from './ipc-dispatcher';
import type { Logger } from './logger';
import { handleNotifications } from './notification-handlers';
import type { NotificationStore } from './notification-store';
import type { Notifier } from './notifier';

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
    const details = { channel, code, site: caller.site, cause };
    if (code === 'INTERNAL_ERROR') logger.error('IPC call failed', details);
    else logger.warn('IPC call rejected', details);
  });
  dispatcher.handle('app.getInfo', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }));

  handleApps(dispatcher, apps);
  handleBackends(dispatcher, apps);
  handleAppsDirectory(dispatcher, appsDirectory, window);
  handleWindow(dispatcher, window);
  handleNotifications(dispatcher, notifications, notifier);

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
  return dispatcher;
};
