import { app } from 'electron';
import type { BrowserWindow } from 'electron';
import type { AppStateStore } from './app-state';
import { IpcDispatcher } from './ipc-dispatcher';

interface HandlerDeps {
  readonly store: AppStateStore;
  readonly window: BrowserWindow;
}

export const createDispatcher = ({ store, window }: HandlerDeps): IpcDispatcher => {
  const dispatcher = new IpcDispatcher();
  dispatcher.handle('app.getInfo', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }));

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

  dispatcher.handle('ui.getState', () => ({ sidebarCollapsed: store.get().sidebarCollapsed }));
  dispatcher.handle('ui.setSidebarCollapsed', ({ collapsed }) => {
    store.update({ sidebarCollapsed: collapsed });
  });
  return dispatcher;
};
