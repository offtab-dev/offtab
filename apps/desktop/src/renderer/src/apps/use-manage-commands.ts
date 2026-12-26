import { SlidersHorizontal } from 'lucide-react';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { AppSummary } from '../../../shared/app-summary';
import type { PaletteCommand } from '../palette/command-registry';
import { useRegisterCommands } from '../palette/use-commands';
import { useAppsStore } from './apps-store';
import { manageAppPath } from './manage-app-path';

/** Two folders with one app would give two commands with the same name. */
const hasCommand = ({ state }: AppSummary): boolean => state !== 'missing' && state !== 'conflict';

const toCommand = ([folder, displayName]: readonly [string, string]): PaletteCommand => ({
  id: `manage.${folder}`,
  title: `Manage ${displayName}`,
  group: 'Go to',
  icon: SlidersHorizontal,
  keywords: ['logs', 'backend', 'dev mode'],
  run: ({ navigate }) => {
    navigate(manageAppPath(folder));
  },
});

/** Opens Offtab's page about each app. */
export const useManageCommands = (): void => {
  const namesByFolder = useAppsStore(
    useShallow(({ apps = [] }) =>
      Object.fromEntries(
        apps.filter(hasCommand).map(({ folder, displayName }) => [folder, displayName] as const),
      ),
    ),
  );
  const commands = useMemo(() => Object.entries(namesByFolder).map(toCommand), [namesByFolder]);
  useRegisterCommands(commands);
};
