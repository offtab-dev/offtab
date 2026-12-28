import { createStore } from 'zustand/vanilla';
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
  /** The folder of the app it's for. Shows that app's icon. */
  readonly appFolder?: string;
  readonly run: (context: CommandContext) => void | Promise<void>;
}

interface CommandRegistryState {
  readonly commands: readonly PaletteCommand[];
  /** Adds commands and returns a function that removes them again. A new id replaces an old one. */
  readonly register: (commands: readonly PaletteCommand[]) => () => void;
}

export const createCommandRegistry = () =>
  createStore<CommandRegistryState>()((set) => ({
    commands: [],
    register: (added) => {
      const addedIds = new Set(added.map((command) => command.id));
      set(({ commands }) => ({
        commands: [...commands.filter((command) => !addedIds.has(command.id)), ...added],
      }));
      return () => {
        set(({ commands }) => ({
          commands: commands.filter((command) => !added.includes(command)),
        }));
      };
    },
  }));

/** The registry every part of Offtab adds its commands to. */
export const commandRegistry = createCommandRegistry();
