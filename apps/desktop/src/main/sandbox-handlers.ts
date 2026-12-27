import type { AppStateStore } from './app-state';
import type { IpcDispatcher } from './ipc-dispatcher';
import type { Sandbox } from './sandbox';

export const handleSandbox = (
  dispatcher: IpcDispatcher,
  sandbox: Pick<Sandbox, 'isAvailable'>,
  store: AppStateStore,
): void => {
  dispatcher.handle('sandbox.getStatus', async () => ({
    isAvailable: await sandbox.isAvailable(),
    level: store.get().sandboxLevel,
  }));
  dispatcher.handle('sandbox.setLevel', ({ level }) => {
    store.update({ sandboxLevel: level });
  });
};
