export type Theme = 'dark' | 'light';

export const DEFAULT_THEME: Theme = 'dark';

/** Switches the whole UI between themes. The Settings page (08-04) will call this. */
export const applyTheme = (theme: Theme): void => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
};
