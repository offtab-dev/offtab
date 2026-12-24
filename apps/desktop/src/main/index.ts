import { join } from 'node:path';
import { app, dialog, session } from 'electron';
import type { Tray } from 'electron';
import { setAppMenu } from './app-menu';
import { createAppCatalogue, keepRefreshing } from './app-catalogue';
import { deleteAppData } from './app-data';
import type { Apps } from './app-handlers';
import { AppLifecycle } from './app-lifecycle';
import { createAppStateStore, loadAppState } from './app-state';
import { loadAppsDirectory } from './apps-directory';
import type { AppsDirectory } from './apps-directory';
import { devCsp } from './content-security-policy';
import { ensureDataDir } from './data-folder';
import { HookRunner } from './hook-runner';
import { loadInstalledApps } from './installed-apps';
import { registerIpc } from './ipc';
import { createDispatcher } from './ipc-handlers';
import { createMainWindow, revealWindow } from './main-window';
import { createLogger, LOG_DIR, setUpLogging } from './logger';
import { guardNavigation } from './navigation';
import { writeNodeShim } from './node-shim';
import { handleOfftabProtocol, registerSchemePrivileges } from './protocol';
import { createTray } from './tray';
import { canShowTrayIcon } from './tray-support';
import { siteOf, UI_ENTRY_URL } from './ui-url';
import { BACKGROUND_COLORS } from '../shared/theme';

const PRELOAD_PATH = join(import.meta.dirname, '../preload/index.cjs');
const UI_ROOT = join(import.meta.dirname, '../renderer');

/** electron-vite's dev server, only set by `pnpm dev`. */
const devServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;
const entryUrl = devServerUrl ?? UI_ENTRY_URL;
const allowedSite = siteOf(new URL(entryUrl));

const logger = createLogger('app');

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

const startApps = async (appsDirectory: AppsDirectory): Promise<Apps> => {
  const appsLogger = createLogger('apps');
  const installedApps = await loadInstalledApps(appsLogger);
  const catalogue = createAppCatalogue({ appsDirectory, installedApps, logger: appsLogger });
  const hooks = new HookRunner({ logDir: join(LOG_DIR, 'apps'), binDir: await writeNodeShim() });
  app.on('will-quit', () => {
    hooks.stopAll();
  });
  const lifecycle = new AppLifecycle({
    catalogue,
    installedApps,
    hooks,
    deleteData: deleteAppData,
    logger: appsLogger,
  });
  const lookForApps = async (): Promise<void> => {
    await catalogue.refresh();
    // Not awaited: a slow onUpdate mustn't stop Offtab noticing other changes.
    void lifecycle.updateChanged();
  };
  await keepRefreshing(lookForApps, appsLogger);
  return { catalogue, lifecycle, installedApps };
};

const showTray = (open: () => void): void => {
  tray = createTray({
    open,
    quit: () => {
      app.quit();
    },
  });
};

const start = async (): Promise<void> => {
  await ensureDataDir();
  setUpLogging();
  logger.info('Offtab started', { version: app.getVersion(), platform: process.platform });
  const [state, appsDirectory, hasTray] = await Promise.all([
    loadAppState(),
    loadAppsDirectory(),
    canShowTrayIcon(),
  ]);
  const apps = await startApps(appsDirectory);
  const store = createAppStateStore(state);

  setAppMenu();
  handleOfftabProtocol({
    uiRoot: UI_ROOT,
    pageOrigin: allowedSite,
    findAppFolder: apps.catalogue.findEnabledPath,
    logger: createLogger('apps'),
  });
  if (devServerUrl) applyDevCsp(devServerUrl);
  const window = createMainWindow(store, {
    entryUrl,
    preloadPath: PRELOAD_PATH,
    backgroundColor: BACKGROUND_COLORS[store.get().theme],
    hasTray,
    isQuitting: () => isQuitting,
  });
  // Same tick as loadURL, so this runs before the page can make a call.
  const ipcLogger = createLogger('ipc');
  const dispatcher = createDispatcher({ apps, appsDirectory, store, window, logger: ipcLogger });
  registerIpc(dispatcher, isOfftabUrl, ipcLogger);
  const open = (): void => {
    revealWindow(window);
  };

  if (hasTray) showTray(open);
  app.on('second-instance', open);
  app.on('activate', open);
};

const main = async (): Promise<void> => {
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
  try {
    await app.whenReady();
    await start();
  } catch (error) {
    logger.error("Offtab couldn't start", error);
    dialog.showErrorBox("Offtab couldn't start", String(error));
    app.exit(1);
  }
};

void main();
