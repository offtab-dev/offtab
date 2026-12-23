import { useSyncExternalStore } from 'react';
import type { Theme } from '../../../shared/theme';

let current: Theme | undefined;
const listeners = new Set<() => void>();

const apply = (theme: Theme): void => {
  current = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  for (const listener of listeners) listener();
};

/** Applies the saved theme at startup. */
export const initTheme = (theme: Theme): void => {
  apply(theme);
};

/** Switches the whole UI and saves the choice. */
export const setTheme = (theme: Theme): void => {
  apply(theme);
  void window.offtab.invoke('ui.setTheme', { theme });
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTheme = (): Theme | undefined => useSyncExternalStore(subscribe, () => current);
