import { useEffect } from 'react';
import { useStore } from 'zustand';
import { commandRegistry } from './command-registry';
import type { PaletteCommand } from './command-registry';

export const useCommands = (): readonly PaletteCommand[] =>
  useStore(commandRegistry, (state) => state.commands);

/** Registers commands while the calling component is mounted. Pass a stable (memoised) list. */
export const useRegisterCommands = (commands: readonly PaletteCommand[]): void => {
  useEffect(() => commandRegistry.getState().register(commands), [commands]);
};
