import { app } from 'electron';
import type { BrowserWindow } from 'electron';
import { BACKGROUND_COLORS } from '../shared/theme';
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
