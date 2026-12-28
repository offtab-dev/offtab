/** `system` follows the computer's setting. */
export const THEME_CHOICES = ['dark', 'light', 'system'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type Theme = Exclude<ThemeChoice, 'system'>;

export const DEFAULT_THEME: Theme = 'dark';

/** Matches `--offtab-color-bg`, so the window isn't a different colour before the page paints. */
export const BACKGROUND_COLORS: Readonly<Record<Theme, string>> = {
  dark: '#1b1d29',
  light: '#e9ebf2',
};
