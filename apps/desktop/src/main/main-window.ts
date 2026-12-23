import { BrowserWindow, dialog, screen } from 'electron';
import type { AppState } from './app-state';
import { saveAppState, saveAppStateSync } from './app-state';
import { fitToScreens } from './window-bounds';

const DEFAULT_SIZE = { width: 1200, height: 800 };
const SAVE_DELAY_MS = 400;

interface MainWindowOptions {
  readonly entryUrl: string;
  readonly preloadPath: string;
  readonly backgroundColor: string;
  readonly hasTray: boolean;
  readonly isQuitting: () => boolean;
}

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
      'Your desktop doesn’t show tray icons, so Offtab has no icon there. To open it again, ' +
      'launch Offtab from your app menu. To quit, press Ctrl+Q in the Offtab window.',
  });
};

/**
 * Creates the main window. Closing it hides it, unless Offtab is quitting. Its size, position
 * and maximised state are saved to `state.json`.
 */
export const createMainWindow = (
  initialState: AppState,
  options: MainWindowOptions,
): BrowserWindow => {
  let state = initialState;
  const window = new BrowserWindow({
    ...initialBounds(state),
    minWidth: 720,
    minHeight: 480,
    show: false,
    backgroundColor: options.backgroundColor,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  const withCurrentBounds = (): AppState => ({
    ...state,
    window: { bounds: window.getNormalBounds(), isMaximized: window.isMaximized() },
  });

  let saveTimer: NodeJS.Timeout | undefined;
  const scheduleSave = (): void => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      state = withCurrentBounds();
      void saveAppState(state);
    }, SAVE_DELAY_MS);
  };
  window.on('resize', scheduleSave);
  window.on('move', scheduleSave);
  window.on('maximize', scheduleSave);
  window.on('unmaximize', scheduleSave);

  window.on('close', (event) => {
    clearTimeout(saveTimer);
    state = withCurrentBounds();
    saveAppStateSync(state);
    if (options.isQuitting()) return;

    event.preventDefault();
    window.hide();
    if (!options.hasTray && !state.hasShownTrayHint) {
      state = { ...state, hasShownTrayHint: true };
      saveAppStateSync(state);
      void showTrayHint();
    }
  });

  window.once('ready-to-show', () => {
    if (state.window?.isMaximized) window.maximize();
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
