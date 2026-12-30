import { app } from 'electron';
import type { Backends } from './backends';
import type { CommandRunner } from './command-runner';

/** Everything that apps have running. */
export interface AppProcesses {
  readonly isAnyRunning: () => boolean;
  /** Stops everything, and never starts anything again. Resolves once it has all gone. */
  readonly stopAll: () => Promise<void>;
}

export const createAppProcesses = (
  commands: Pick<CommandRunner, 'isBusy' | 'stopAll'>,
  backends: Pick<Backends, 'names' | 'stopAll'>,
): AppProcesses => ({
  isAnyRunning: () => commands.isBusy() || backends.names().length > 0,
  stopAll: async () => {
    await Promise.all([commands.stopAll(), backends.stopAll()]);
  },
});

/** Holds up quitting until apps have stopped, which gives their backends time to finish. */
export const stopAppsOnQuit = ({ isAnyRunning, stopAll }: AppProcesses): void => {
  const stopThenExit = async (): Promise<void> => {
    await stopAll();
    app.exit();
  };
  app.on('will-quit', (event) => {
    if (!isAnyRunning()) return;
    event.preventDefault();
    void stopThenExit();
  });
};
