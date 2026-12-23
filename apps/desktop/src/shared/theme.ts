export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = 'dark';

/** Matches `--offtab-color-bg`, so the window isn't a different colour before the page paints. */
export const BACKGROUND_COLORS: Readonly<Record<Theme, string>> = {
  dark: '#151311',
  light: '#fbfaf8',
};
