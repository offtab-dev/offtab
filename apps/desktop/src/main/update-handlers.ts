import type { IpcDispatcher } from './ipc-dispatcher';
import type { Updater } from './updater';

export const handleUpdates = (
  dispatcher: IpcDispatcher,
  { getStatus, check }: Pick<Updater, 'getStatus' | 'check'>,
): void => {
  dispatcher.handle('updates.getStatus', getStatus);
  // Not awaited: a download can take minutes. `updates.getStatus` says how it goes.
  dispatcher.handle('updates.check', () => void check());
};
