import { app } from 'electron';
import type { BrowserWindow } from 'electron';
import { BACKGROUND_COLORS } from '../shared/theme';
import type { AppCatalogue } from './app-catalogue';
import type { AppLifecycle } from './app-lifecycle';
import type { AppStateStore } from './app-state';
import type { AppsDirectory } from './apps-directory';
import { handleAppsDirectory } from './apps-directory-handlers';
import { IpcDispatcher } from './ipc-dispatcher';
import type { Logger } from './logger';

interface HandlerDeps {
  readonly catalogue: AppCatalogue;
  readonly lifecycle: AppLifecycle;
  readonly appsDirectory: AppsDirectory;
  readonly store: AppStateStore;
  readonly window: BrowserWindow;
  readonly logger: Logger;
}

const handleApps = (
  dispatcher: IpcDispatcher,
  catalogue: AppCatalogue,
  lifecycle: AppLifecycle,
): void => {
  dispatcher.handle('apps.list', () => catalogue.list());
  dispatcher.handle('apps.getReview', ({ name }) => lifecycle.getReview(name));
  dispatcher.handle('apps.enable', ({ name, approval }) => lifecycle.enable(name, approval));
  dispatcher.handle('apps.disable', ({ name }) => lifecycle.disable(name));
};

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
  catalogue,
  lifecycle,
  appsDirectory,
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

  handleApps(dispatcher, catalogue, lifecycle);
  handleAppsDirectory(dispatcher, appsDirectory, window);
  handleWindow(dispatcher, window);

  dispatcher.handle('ui.getState', () => {
    const { sidebarCollapsed, theme } = store.get();
    return { sidebarCollapsed, theme };
  });
  dispatcher.handle('ui.setSidebarCollapsed', ({ collapsed }) => {
    store.update({ sidebarCollapsed: collapsed });
  });
  dispatcher.handle('ui.setTheme', ({ theme }) => {
    store.update({ theme });
    window.setBackgroundColor(BACKGROUND_COLORS[theme]);
  });
  return dispatcher;
};
