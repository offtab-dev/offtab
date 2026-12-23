import type { LucideIcon } from 'lucide-react';
import { Bell, CalendarClock, LayoutGrid, Moon, Settings, Sun } from 'lucide-react';
import { useMemo } from 'react';
import { setTheme, useTheme } from '../theme/theme';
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
  goTo('schedules', 'Schedules', CalendarClock, ['jobs']),
  goTo('notifications', 'Notifications', Bell, ['alerts']),
  goTo('settings', 'Settings', Settings, ['preferences']),
];

/** Offtab's own commands: its pages, and switching theme. */
export const useCoreCommands = (): void => {
  const theme = useTheme();

  const commands = useMemo((): readonly PaletteCommand[] => {
    const isDark = theme !== 'light';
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
  }, [theme]);

  useRegisterCommands(commands);
};
