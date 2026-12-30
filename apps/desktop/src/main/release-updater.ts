import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { app } from 'electron';
import type { AppUpdater } from 'electron-updater';
import { createLogger } from './logger';
import type { Logger } from './logger';
import { restartAfterFailure } from './restart-after-failure';
import { createUpdater } from './updater';
import type { Updater, UpdateSource } from './updater';

/** The library sends a random ID that never changes, for giving an update to only some people. */
const SAME_ID_FOR_EVERYONE = { 'x-user-staging-id': 'offtab' };

const loadLibrary = async (logger: Logger): Promise<AppUpdater> => {
  const { autoUpdater } = await import('electron-updater');
  // Without `debug`, which lists every block of a download.
  const { info, warn, error } = logger;
  autoUpdater.logger = { info, warn, error };
  autoUpdater.requestHeaders = SAME_ID_FOR_EVERYONE;
  autoUpdater.autoDownload = false;
  // Apps have to stop first, and a `.deb` would ask for a password when the user only wants to quit.
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.disableWebInstaller = true;
  return autoUpdater;
};

/** Whether it's an AppImage, or came from a `.deb` or `.rpm`, which have a `package-type` file. */
const isInstalledOnLinux = (): boolean => {
  if (process.env.APPIMAGE !== undefined) return true;
  return existsSync(join(process.resourcesPath, 'package-type'));
};

const canUpdate = (): boolean => {
  if (!app.isPackaged) return false;
  // macOS only lets signed apps update themselves.
  if (process.platform === 'darwin') return false;
  return process.platform !== 'linux' || isInstalledOnLinux();
};

/** The library reports a failure as an event, before `quitAndInstall` returns. */
const installNow = (library: AppUpdater): void => {
  const failures: Error[] = [];
  library.once('error', (error) => failures.push(error));
  library.quitAndInstall();
  const [failure] = failures;
  if (failure) throw failure;
};

/** `undefined` when this Offtab can't update itself. */
const createUpdateSource = (logger: Logger): UpdateSource | undefined => {
  if (!canUpdate()) return undefined;
  let loading: Promise<AppUpdater> | undefined;
  const load = (): Promise<AppUpdater> => (loading ??= loadLibrary(logger));
  return {
    findNewer: async () => {
      const library = await load();
      const result = await library.checkForUpdates();
      if (!result?.isUpdateAvailable) return null;
      return result.updateInfo.version;
    },
    download: async () => {
      const library = await load();
      await library.downloadUpdate();
    },
    install: async () => {
      const library = await load();
      // The new version can open before this one has closed, and would quit if it saw it.
      app.releaseSingleInstanceLock();
      installNow(library);
    },
  };
};

/** Updates Offtab from its releases on GitHub. */
export const createReleaseUpdater = (stopApps: () => Promise<void>): Updater => {
  const logger = createLogger('updates');
  return createUpdater({
    source: createUpdateSource(logger),
    stopApps,
    restartAfterFailure,
    logger,
  });
};
