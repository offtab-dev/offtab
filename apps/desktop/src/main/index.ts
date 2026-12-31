import { join } from 'node:path';
import { app, dialog, session, shell } from 'electron';
import type { BrowserWindow, Tray } from 'electron';
import type { NodeStatus } from '../shared/node-status';
import { AppBackends } from './app-backends';
import type { AppBuilder } from './app-builder';
import { startAppCallServer } from './app-call-server';
import type { AppCallServer } from './app-call-server';
import { appLogFile, createAppLogs } from './app-log';
import { setAppMenu } from './app-menu';
import { createAppCatalogue, keepRefreshing } from './app-catalogue';
import { APP_DATA_DIR, deleteAppData, ensureSecretsFolder } from './app-data';
import type { Apps } from './app-handlers';
import { AppLifecycle } from './app-lifecycle';
import { createAppPythonResolver } from './app-python';
import { createAppStateStore, loadAppState } from './app-state';
import type { AppStateStore } from './app-state';
import { loadAppsDirectory } from './apps-directory';
import type { AppsDirectory } from './apps-directory';
import { createBackendKeeper } from './backend-keeper';
import { createBackends } from './backends';
import { explainSandbox, isSandboxOff } from './chromium-sandbox';
import { writeClientFiles } from './client-files';
import { CommandRunner } from './command-runner';
import { describeNode } from './computer-node';
import { devCsp } from './content-security-policy';
import { createBuilder } from './create-builder';
import { ensureDataDir } from './data-folder';
import { findHiddenPaths } from './hidden-paths';
import { HookRunner } from './hook-runner';
import { loadInstalledApps } from './installed-apps';
import { registerIpc } from './ipc';
import { createDispatcher } from './ipc-handlers';
import { createMainWindow, revealWindow, showPage } from './main-window';
import { createLogger, LOG_DIR, setUpLogging } from './logger';
import type { Logger } from './logger';
import { guardNavigation } from './navigation';
import { createNodeSetting, lookForNode } from './node-setting';
import { loadNotifications } from './notification-store';
import type { NotificationStore } from './notification-store';
import { createNotifier } from './notifier';
import type { Notifier } from './notifier';
import { showPopup } from './popup';
import { handleOfftabProtocol, registerSchemePrivileges } from './protocol';
import { createReleaseUpdater } from './release-updater';
import { createSandbox } from './sandbox';
import type { Sandbox } from './sandbox';
import { createAppProcesses, stopAppsOnQuit } from './stop-apps';
import { showTray } from './tray';
import { canShowTrayIcon } from './tray-support';
import { siteOf, UI_ENTRY_URL } from './ui-url';
import type { Updater } from './updater';
import { applyTheme, currentBackground, keepBackgroundCurrent } from './window-theme';

/** The `appId` in `electron-builder.yml`. */
const APP_ID = 'dev.offtab.desktop';
const PRELOAD_PATH = join(import.meta.dirname, '../preload/index.cjs');
const UI_ROOT = join(import.meta.dirname, '../renderer');
const APP_LOG_DIR = join(LOG_DIR, 'apps');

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

const lookForApps = async ({
  catalogue,
  lifecycle,
  appBackends,
}: Pick<Apps, 'catalogue' | 'lifecycle' | 'appBackends'>): Promise<void> => {
  await catalogue.refresh();
  // Not awaited: a slow onUpdate mustn't stop Offtab noticing other changes.
  void lifecycle.updateChanged();
  appBackends.sync();
};

/** Builds apps that were edited while Offtab was closed, before their pages and backends start. */
const buildEditedApps = async (
  { catalogue }: Pick<Apps, 'catalogue'>,
  builder: AppBuilder,
): Promise<void> => {
  await catalogue.refresh();
  const enabled = catalogue.list().flatMap(({ name, isEnabled }) => {
    if (name === null || !isEnabled) return [];
    return catalogue.find(name) ?? [];
  });
  await builder.buildChanged(enabled);
};

const startLookingForApps = async (
  apps: Parameters<typeof lookForApps>[0],
  builder: AppBuilder,
  logger: Logger,
): Promise<void> => {
  await buildEditedApps(apps, builder);
  await keepRefreshing(() => lookForApps(apps), logger);
};

const startSandbox = async (store: AppStateStore, logger: Logger): Promise<Sandbox> => {
  await ensureSecretsFolder();
  const getLevel = () => store.get().sandboxLevel;
  return createSandbox({ hiddenPaths: findHiddenPaths(), getLevel, logger });
};

const createLogs = (): Pick<Apps, 'openLog' | 'logFileOf'> => ({
  openLog: createAppLogs(APP_LOG_DIR),
  logFileOf: (name) => appLogFile(APP_LOG_DIR, name),
});

/** What runs apps' backends and commands. */
const setUpPrograms = async (
  store: AppStateStore,
  foundNode: NodeStatus,
  { openLog }: Pick<Apps, 'openLog'>,
  logger: Logger,
) => {
  const sandbox = await startSandbox(store, logger);
  const commands = new CommandRunner(openLog, sandbox);
  const clients = await writeClientFiles();
  const nodeSetting = await createNodeSetting(foundNode, { store, clients, logger });
  return { sandbox, commands, clients, nodeSetting };
};

const startApps = async (
  appsDirectory: AppsDirectory,
  callServer: AppCallServer,
  store: AppStateStore,
  foundNode: NodeStatus,
): Promise<Apps> => {
  const appsLogger = createLogger('apps');
  const installedApps = await loadInstalledApps(appsLogger);
  const catalogue = createAppCatalogue({ appsDirectory, installedApps, logger: appsLogger });
  const logs = createLogs();
  const programs = await setUpPrograms(store, foundNode, logs, appsLogger);
  const { sandbox, commands, clients, nodeSetting } = programs;
  const resolvePython = createAppPythonResolver({ commands, sandbox, logger: appsLogger });
  const forApps = { nodeSetting, clients, callServer, dataRoot: APP_DATA_DIR };
  const backends = createBackends({
    ...forApps,
    findPython: ({ name, path }, signal) => resolvePython(name, path, signal),
    ...logs,
    keeper: await createBackendKeeper(appsLogger),
    sandbox,
  });
  const processes = createAppProcesses(commands, backends);
  stopAppsOnQuit(processes);
  const appBackends = new AppBackends({ backends, catalogue, installedApps, logger: appsLogger });
  const forBuilds = { commands, backends: appBackends, nodeSetting, ...logs };
  const builder = createBuilder({ ...forBuilds, logger: appsLogger });
  const lifecycle = new AppLifecycle({
    backends: appBackends,
    builder,
    catalogue,
    installedApps,
    hooks: new HookRunner({ commands, ...forApps }),
    deleteData: deleteAppData,
    logger: appsLogger,
  });
  const found = { catalogue, lifecycle, appBackends, nodeSetting };
  await startLookingForApps(found, builder, appsLogger);
  return { ...found, installedApps, backends, builder, sandbox, processes, ...logs };
};

const startNotifier = (
  { catalogue }: Apps,
  notifications: NotificationStore,
  store: AppStateStore,
  window: BrowserWindow,
): Notifier => {
  const notificationsLogger = createLogger('notifications');
  const openLink = async (url: string): Promise<void> => {
    try {
      await shell.openExternal(url);
    } catch (error) {
      notificationsLogger.warn("A link couldn't be opened", error);
    }
  };
  return createNotifier({
    catalogue,
    notifications,
    isDoNotDisturb: () => store.get().isDoNotDisturb,
    showPopup: (popup) => {
      showPopup(popup, notificationsLogger);
    },
    openPage: (path) => {
      showPage(window, path);
    },
    openLink: (url) => void openLink(url),
    logger: notificationsLogger,
  });
};

/** The window hides when it's closed. These bring it back. */
const letUserReopen = (
  window: BrowserWindow,
  notifications: NotificationStore,
  updater: Updater,
  hasTray: boolean,
): void => {
  const open = (): void => {
    revealWindow(window);
  };
  if (hasTray) tray = showTray(open, notifications, updater);
  app.on('second-instance', open);
  app.on('activate', open);
};

const serveFiles = ({ catalogue, backends }: Apps): void => {
  handleOfftabProtocol({
    uiRoot: UI_ROOT,
    pageOrigin: allowedSite,
    findAppFolder: catalogue.findEnabledPath,
    connectionTo: backends.connectionTo,
    logger: createLogger('apps'),
  });
  if (devServerUrl) applyDevCsp(devServerUrl);
};

const openWindow = (store: AppStateStore, hasTray: boolean): BrowserWindow => {
  const window = createMainWindow(store, {
    entryUrl,
    preloadPath: PRELOAD_PATH,
    backgroundColor: currentBackground(),
    hasTray,
    isQuitting: () => isQuitting,
  });
  keepBackgroundCurrent(window);
  return window;
};

const start = async (): Promise<void> => {
  logger.info('Offtab started', { version: app.getVersion(), platform: process.platform });
  const store = createAppStateStore(await loadAppState(), logger);
  const [appsDirectory, notifications, hasTray, foundNode] = await Promise.all([
    loadAppsDirectory(),
    loadNotifications(() => store.get().notificationLimits),
    canShowTrayIcon(),
    lookForNode({ store, logger }),
  ]);
  logger.info(`Apps use ${describeNode(foundNode.node)}`);
  const callServer = await startAppCallServer(createLogger('app-calls'));
  app.on('quit', callServer.close);
  const apps = await startApps(appsDirectory, callServer, store, foundNode);

  setAppMenu();
  serveFiles(apps);
  applyTheme(store.get().theme);
  const window = openWindow(store, hasTray);
  // Same tick as loadURL, so this runs before the page can make a call.
  const ipcLogger = createLogger('ipc');
  const notifier = startNotifier(apps, notifications, store, window);
  const updater = createReleaseUpdater(apps.processes.stopAll);
  const dispatcher = createDispatcher({
    apps,
    appsDirectory,
    notifications,
    notifier,
    store,
    updater,
    window,
    logger: ipcLogger,
  });
  registerIpc(dispatcher, isOfftabUrl, ipcLogger);
  callServer.serve(dispatcher);
  letUserReopen(window, notifications, updater, hasTray);
  updater.keepChecking();
};

const main = async (): Promise<void> => {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  // Windows needs an ID to show pop-ups. The installer gives the Start menu's shortcut the same one.
  if (process.platform === 'win32') {
    app.setAppUserModelId(app.isPackaged ? APP_ID : process.execPath);
  }
  registerSchemePrivileges();
  guardNavigation(isOfftabUrl);
  app.on('before-quit', () => {
    isQuitting = true;
    tray?.destroy();
  });
  try {
    await app.whenReady();
    await ensureDataDir();
    setUpLogging();
    if (isSandboxOff()) {
      logger.error("Offtab won't start without Chromium's sandbox");
      await explainSandbox();
      app.quit();
      return;
    }
    await start();
  } catch (error) {
    logger.error("Offtab couldn't start", error);
    dialog.showErrorBox("Offtab couldn't start", String(error));
    app.exit(1);
  }
};

void main();
