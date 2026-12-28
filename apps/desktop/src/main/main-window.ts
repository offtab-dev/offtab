import { BrowserWindow, dialog, screen } from 'electron';
import type { BrowserWindowConstructorOptions } from 'electron';
import type { AppState, AppStateStore } from './app-state';
import { resourcePath } from './resources';
import { fitToScreens } from './window-bounds';

const DEFAULT_SIZE = { width: 1200, height: 800 };
// Centres the 12px traffic lights in the 48px title bar.
const TRAFFIC_LIGHTS = { x: 18, y: 18 };

interface MainWindowOptions {
  readonly entryUrl: string;
  readonly preloadPath: string;
  readonly backgroundColor: string;
  readonly hasTray: boolean;
  readonly isQuitting: () => boolean;
}

/** No system frame: Offtab draws its own title bar. macOS keeps its traffic lights. */
const frameOptions = (): BrowserWindowConstructorOptions =>
  process.platform === 'darwin'
    ? { titleBarStyle: 'hidden', trafficLightPosition: TRAFFIC_LIGHTS }
    : { frame: false };

const initialBounds = (state: AppState): Partial<Electron.Rectangle> => {
  const saved = state.window?.bounds;
  if (!saved) return DEFAULT_SIZE;
  return fitToScreens(
    saved,
    screen.getAllDisplays().map((display) => display.workArea),
  );
};

const showTrayHint = async (): Promise<void> => {
  await dialog.showMessageBox({
    type: 'info',
    message: 'Offtab is still running',
    detail:
      "Your desktop doesn't show tray icons, so Offtab has no icon there. To open it again, " +
      'launch Offtab from your app menu. To quit, press Ctrl+Q in the Offtab window.',
  });
};

/** Saves size, position and maximised state as they change, and once more on close. */
const saveBoundsOnChange = (window: BrowserWindow, store: AppStateStore): void => {
  const saveBounds = (): void => {
    store.update({
      window: { bounds: window.getNormalBounds(), isMaximized: window.isMaximized() },
    });
  };
  window.on('resize', saveBounds);
  window.on('move', saveBounds);
  window.on('maximize', saveBounds);
  window.on('unmaximize', saveBounds);
  window.on('close', () => {
    saveBounds();
    store.saveNow();
  });
};

/** Closing hides the window unless Offtab is quitting. Without a tray, explain once. */
const hideOnClose = (
  window: BrowserWindow,
  store: AppStateStore,
  options: MainWindowOptions,
): void => {
  window.on('close', (event) => {
    if (options.isQuitting()) return;

    event.preventDefault();
    window.hide();
    if (options.hasTray || store.get().hasShownTrayHint) return;
    store.update({ hasShownTrayHint: true });
    store.saveNow();
    void showTrayHint();
  });
};

/**
 * Creates the main window. Closing it hides it, unless Offtab is quitting. Its size, position
 * and maximised state are saved to `state.json`.
 */
export const createMainWindow = (
  store: AppStateStore,
  options: MainWindowOptions,
): BrowserWindow => {
  const window = new BrowserWindow({
    ...initialBounds(store.get()),
    ...frameOptions(),
    minWidth: 720,
    minHeight: 480,
    show: false,
    backgroundColor: options.backgroundColor,
    // For Linux, where an AppImage has no menu entry to take one from. The others use the app's own.
    ...(process.platform === 'linux' && { icon: resourcePath('icon.png') }),
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  saveBoundsOnChange(window, store);
  hideOnClose(window, store, options);
  window.once('ready-to-show', () => {
    if (store.get().window?.isMaximized) window.maximize();
    window.show();
  });
  void window.loadURL(options.entryUrl);
  return window;
};

export const revealWindow = (window: BrowserWindow): void => {
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
};

/** Shows the window at one of Offtab's pages. Only the hash changes, so nothing reloads. */
export const showPage = (window: BrowserWindow, path: string): void => {
  const current = window.webContents.getURL();
  const url = new URL(current);
  url.hash = path;
  if (url.href !== current) void window.loadURL(url.href);
  revealWindow(window);
};
