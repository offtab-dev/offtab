import { ScrollText } from 'lucide-react';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAppsStore } from '../apps/apps-store';
import type { PaletteCommand } from '../palette/command-registry';
import { useRegisterCommands } from '../palette/use-commands';

/** Opens the logs of each app that's on. The only way there for an app with no pages. */
export const useLogCommands = (): void => {
  const displayNames = useAppsStore(
    useShallow(({ apps = [] }) =>
      Object.fromEntries(
        apps.flatMap(({ name, displayName, isEnabled }) =>
          name !== null && isEnabled ? [[name, displayName] as const] : [],
        ),
      ),
    ),
  );
  const commands = useMemo(
    () =>
      Object.entries(displayNames).map(([name, displayName]): PaletteCommand => ({
        id: `logs.${name}`,
        title: `${displayName} logs`,
        group: 'Go to',
        icon: ScrollText,
        keywords: ['backend', 'output'],
        run: ({ navigate }) => {
          navigate(`/logs/${name}`);
        },
      })),
    [displayNames],
  );
  useRegisterCommands(commands);
};
