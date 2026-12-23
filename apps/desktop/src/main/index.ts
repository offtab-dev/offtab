import { join } from 'node:path';
import { app, BrowserWindow, dialog, session } from 'electron';
import { devCsp } from './content-security-policy';
import { registerIpc } from './ipc';
import { IpcDispatcher } from './ipc-dispatcher';
import { guardNavigation } from './navigation';
import { handleUiProtocol, registerSchemePrivileges, siteOf, UI_ENTRY_URL } from './protocol';

const PRELOAD_PATH = join(import.meta.dirname, '../preload/index.cjs');
const UI_ROOT = join(import.meta.dirname, '../renderer');
const DARK_BACKGROUND = '#151311';

/** electron-vite's dev server, only set by `pnpm dev`. */
const devServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;
const entryUrl = devServerUrl ?? UI_ENTRY_URL;
const allowedSite = siteOf(new URL(entryUrl));

function isOfftabUrl(url: string): boolean {
  return URL.canParse(url) && siteOf(new URL(url)) === allowedSite;
}

function applyDevCsp(serverUrl: string): void {
  const csp = devCsp(serverUrl);
  session.defaultSession.webRequest.onHeadersReceived(
    { urls: [`${new URL(serverUrl).origin}/*`] },
    (details, callback) => {
      callback({
        responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [csp] },
      });
    },
  );
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    show: false,
    backgroundColor: DARK_BACKGROUND,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  window.once('ready-to-show', () => {
    window.show();
  });
  void window.loadURL(entryUrl);
}

registerSchemePrivileges();
guardNavigation(isOfftabUrl);

function createDispatcher(): IpcDispatcher {
  const dispatcher = new IpcDispatcher();
  dispatcher.handle('app.getInfo', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }));
  return dispatcher;
}

function start(): void {
  handleUiProtocol(UI_ROOT);
  registerIpc(createDispatcher(), isOfftabUrl);
  if (devServerUrl) applyDevCsp(devServerUrl);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

app
  .whenReady()
  .then(start)
  .catch((error: unknown) => {
    dialog.showErrorBox('Offtab couldn’t start', String(error));
    app.exit(1);
  });

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
