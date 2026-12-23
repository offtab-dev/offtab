import { ipcMain } from 'electron';
import { IPC_INVOKE_CHANNEL } from '../shared/ipc-protocol';
import type { IpcResult } from '../shared/ipc-protocol';
import type { IpcDispatcher } from './ipc-dispatcher';
import { siteOf } from './protocol';

/** Routes every renderer call through the dispatcher. Only Offtab's own pages may call. */
export const registerIpc = (
  dispatcher: IpcDispatcher,
  isOfftabUrl: (url: string) => boolean,
): void => {
  ipcMain.handle(
    IPC_INVOKE_CHANNEL,
    async (event, channel: unknown, request: unknown): Promise<IpcResult<unknown>> => {
      const url = event.senderFrame?.url ?? '';
      if (!isOfftabUrl(url)) {
        return { ok: false, error: { code: 'FORBIDDEN_CALLER', message: 'Caller not allowed.' } };
      }
      return dispatcher.dispatch({ site: siteOf(new URL(url)) }, channel, request);
    },
  );
};
