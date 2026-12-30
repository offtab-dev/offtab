import type { IpcDispatcher } from './ipc-dispatcher';
import type { Updater } from './updater';

export const handleUpdates = (
  dispatcher: IpcDispatcher,
  { getStatus, check, install }: Pick<Updater, 'getStatus' | 'check' | 'install'>,
): void => {
  dispatcher.handle('updates.getStatus', getStatus);
  // Not awaited: a download can take minutes. `updates.getStatus` says how it goes.
  dispatcher.handle('updates.check', () => void check());
  dispatcher.handle('updates.install', () => void install());
};
