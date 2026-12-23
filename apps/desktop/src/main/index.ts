import { join } from 'node:path';
import { app, dialog, session } from 'electron';
import type { Tray } from 'electron';
import { loadAppState } from './app-state';
import { devCsp } from './content-security-policy';
import { ensureDataDir } from './data-folder';
import { registerIpc } from './ipc';
import { IpcDispatcher } from './ipc-dispatcher';
import { createMainWindow, revealWindow } from './main-window';
import { guardNavigation } from './navigation';
import { handleUiProtocol, registerSchemePrivileges } from './protocol';
import { createTray } from './tray';
import { canShowTrayIcon } from './tray-support';
import { siteOf, UI_ENTRY_URL } from './ui-url';

const PRELOAD_PATH = join(import.meta.dirname, '../preload/index.cjs');
const UI_ROOT = join(import.meta.dirname, '../renderer');
const DARK_BACKGROUND = '#151311';

/** electron-vite's dev server, only set by `pnpm dev`. */
const devServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;
const entryUrl = devServerUrl ?? UI_ENTRY_URL;
const allowedSite = siteOf(new URL(entryUrl));

/** Kept at module level so the tray icon isn't garbage-collected. */
let tray: Tray | undefined;
let isQuitting = false;

const isOfftabUrl = (url: string): boolean => {
  return URL.canParse(url) && siteOf(new URL(url)) === allowedSite;
};

const applyDevCsp = (serverUrl: string): void => {
  const csp = devCsp(serverUrl);
  session.defaultSession.webRequest.onHeadersReceived(
    { urls: [`${new URL(serverUrl).origin}/*`] },
    (details, callback) => {
      callback({
        responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [csp] },
      });
    },
  );
};

const createDispatcher = (): IpcDispatcher => {
  const dispatcher = new IpcDispatcher();
  dispatcher.handle('app.getInfo', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }));
  return dispatcher;
};

const start = async (): Promise<void> => {
  await ensureDataDir();
  const [state, hasTray] = await Promise.all([loadAppState(), canShowTrayIcon()]);

  handleUiProtocol(UI_ROOT);
  if (devServerUrl) applyDevCsp(devServerUrl);
  registerIpc(createDispatcher(), isOfftabUrl);

  const window = createMainWindow(state, {
    entryUrl,
    preloadPath: PRELOAD_PATH,
    backgroundColor: DARK_BACKGROUND,
    hasTray,
    isQuitting: () => isQuitting,
  });
  const open = (): void => {
    revealWindow(window);
  };

  if (hasTray) {
    tray = createTray({
      open,
      quit: () => {
        app.quit();
      },
    });
  }
  app.on('second-instance', open);
  app.on('activate', open);
};

const main = (): void => {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  registerSchemePrivileges();
  guardNavigation(isOfftabUrl);
  app.on('before-quit', () => {
    isQuitting = true;
    tray?.destroy();
  });
  app
    .whenReady()
    .then(start)
    .catch((error: unknown) => {
      dialog.showErrorBox('Offtab couldn’t start', String(error));
      app.exit(1);
    });
};

main();
