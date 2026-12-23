import { useEffect, useSyncExternalStore } from 'react';
import { commandRegistry } from './command-registry';
import type { PaletteCommand } from './command-registry';

export const useCommands = (): readonly PaletteCommand[] =>
  useSyncExternalStore(commandRegistry.subscribe, commandRegistry.list);

/** Registers commands while the calling component is mounted. Pass a stable (memoised) list. */
export const useRegisterCommands = (commands: readonly PaletteCommand[]): void => {
  useEffect(() => commandRegistry.register(commands), [commands]);
};
