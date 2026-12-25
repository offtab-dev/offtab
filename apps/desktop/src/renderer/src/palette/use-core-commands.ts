import type { LucideIcon } from 'lucide-react';
import { Bell, LayoutGrid, Moon, Settings, Sun } from 'lucide-react';
import { useMemo } from 'react';
import { useNotificationsPanelStore } from '../notifications/notifications-panel-store';
import { useThemeStore } from '../theme/theme-store';
import type { PaletteCommand } from './command-registry';
import { useRegisterCommands } from './use-commands';

const goTo = (
  path: string,
  title: string,
  icon: LucideIcon,
  keywords: readonly string[],
): PaletteCommand => ({
  id: `go.${path}`,
  title,
  group: 'Go to',
  icon,
  keywords,
  run: ({ navigate }) => {
    navigate(`/${path}`);
  },
});

const PAGES: readonly PaletteCommand[] = [
  goTo('apps', 'Manage apps', LayoutGrid, ['library']),
  {
    id: 'go.notifications',
    title: 'Notifications',
    group: 'Go to',
    icon: Bell,
    keywords: ['alerts'],
    run: () => {
      useNotificationsPanelStore.getState().setOpen(true);
    },
  },
  goTo('settings', 'Settings', Settings, ['preferences']),
];

/** Offtab's own commands: its pages, the notifications panel, and switching theme. */
export const useCoreCommands = (): void => {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  const commands = useMemo((): readonly PaletteCommand[] => {
    const isDark = theme === 'dark';
    const themeCommand: PaletteCommand = {
      id: 'theme.switch',
      title: isDark ? 'Switch to light theme' : 'Switch to dark theme',
      group: 'Actions',
      icon: isDark ? Sun : Moon,
      keywords: ['theme', 'appearance', 'dark', 'light'],
      run: () => {
        setTheme(isDark ? 'light' : 'dark');
      },
    };
    return [...PAGES, themeCommand];
  }, [theme, setTheme]);

  useRegisterCommands(commands);
};
