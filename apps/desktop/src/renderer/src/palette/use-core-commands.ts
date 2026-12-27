import type { LucideIcon } from 'lucide-react';
import { Bell, LayoutGrid, Settings } from 'lucide-react';
import { useNotificationsPanelStore } from '../notifications/notifications-panel-store';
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
  goTo('settings', 'Settings', Settings, ['preferences', 'theme', 'appearance']),
];

/** Offtab's own commands: its pages, and the notifications panel. */
export const useCoreCommands = (): void => {
  useRegisterCommands(PAGES);
};
