import { nativeTheme } from 'electron';
import type { BrowserWindow } from 'electron';
import { BACKGROUND_COLORS } from '../shared/theme';
import type { ThemeChoice } from '../shared/theme';

/** Pages see it as `prefers-color-scheme`. Menus and dialogs follow it too. */
export const applyTheme = (choice: ThemeChoice): void => {
  nativeTheme.themeSource = choice;
};

export const currentBackground = (): string =>
  BACKGROUND_COLORS[nativeTheme.shouldUseDarkColors ? 'dark' : 'light'];

/** Changes the window's background with the theme, including when the computer's changes. */
export const keepBackgroundCurrent = (window: BrowserWindow): void => {
  nativeTheme.on('updated', () => {
    if (!window.isDestroyed()) window.setBackgroundColor(currentBackground());
  });
};
