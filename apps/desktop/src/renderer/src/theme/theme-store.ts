import { create } from 'zustand';
import { DEFAULT_THEME } from '../../../shared/theme';
import type { Theme } from '../../../shared/theme';

interface ThemeState {
  readonly theme: Theme;
  /** Switches the whole UI and saves the choice. */
  readonly setTheme: (theme: Theme) => void;
}

const applyToPage = (theme: Theme): void => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
};

export const useThemeStore = create<ThemeState>()((set) => ({
  theme: DEFAULT_THEME,
  setTheme: (theme) => {
    applyToPage(theme);
    set({ theme });
    void window.offtab.invoke('ui.setTheme', { theme });
  },
}));

/** Applies the saved theme at startup, without saving it again. */
export const initTheme = (theme: Theme): void => {
  applyToPage(theme);
  useThemeStore.setState({ theme });
};
