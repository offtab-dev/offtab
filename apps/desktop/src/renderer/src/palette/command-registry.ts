import type { LucideIcon } from 'lucide-react';

/** Groups, in the order the palette shows them. */
export const COMMAND_GROUPS = ['Go to', 'Actions'] as const;
export type CommandGroup = (typeof COMMAND_GROUPS)[number];

export interface CommandContext {
  readonly navigate: (to: string) => void;
}

export interface PaletteCommand {
  /** Unique across all commands, for example `go.settings` or `app.matchday.open`. */
  readonly id: string;
  readonly title: string;
  readonly group: CommandGroup;
  /** Extra words that should find this command. */
  readonly keywords?: readonly string[];
  /** Short muted text on the right, such as where the command applies. */
  readonly hint?: string;
  readonly icon?: LucideIcon;
  readonly run: (context: CommandContext) => void | Promise<void>;
}

export interface CommandRegistry {
  /** Adds commands and returns a function that removes them again. A new id replaces an old one. */
  readonly register: (commands: readonly PaletteCommand[]) => () => void;
  readonly list: () => readonly PaletteCommand[];
  readonly subscribe: (listener: () => void) => () => void;
}

export const createCommandRegistry = (): CommandRegistry => {
  const commands = new Map<string, PaletteCommand>();
  const listeners = new Set<() => void>();
  let snapshot: readonly PaletteCommand[] = [];

  const changed = (): void => {
    snapshot = [...commands.values()];
    for (const listener of listeners) listener();
  };

  return {
    register: (added) => {
      for (const command of added) commands.set(command.id, command);
      changed();
      return () => {
        for (const command of added) {
          if (commands.get(command.id) === command) commands.delete(command.id);
        }
        changed();
      };
    },
    list: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

/** The registry every part of Offtab adds its commands to. */
export const commandRegistry = createCommandRegistry();
