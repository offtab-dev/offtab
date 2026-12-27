import { create } from 'zustand';
import { DEFAULT_THEME } from '../../../shared/theme';
import type { Theme, ThemeChoice } from '../../../shared/theme';

interface ThemeState {
  /** What the user chose. */
  readonly choice: ThemeChoice;
  /** What Offtab looks like now. */
  readonly theme: Theme;
  /** Saves the choice. The main process then changes `prefers-color-scheme` to match. */
  readonly choose: (choice: ThemeChoice) => void;
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

export const useThemeStore = create<ThemeState>()((set) => ({
  choice: DEFAULT_THEME,
  theme: DEFAULT_THEME,
  choose: (choice) => {
    set({ choice });
    void window.offtab.invoke('ui.setTheme', { theme: choice });
  },
}));

const showCurrentTheme = (): void => {
  const theme: Theme = darkQuery.matches ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', theme === 'dark');
  useThemeStore.setState({ theme });
};

/** Shows the saved theme at startup, and follows it from then on. */
export const initTheme = (choice: ThemeChoice): void => {
  useThemeStore.setState({ choice });
  showCurrentTheme();
  darkQuery.addEventListener('change', showCurrentTheme);
};
