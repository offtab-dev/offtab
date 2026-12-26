import { ipcMain } from 'electron';
import { IPC_INVOKE_CHANNEL } from '../shared/ipc-protocol';
import type { IpcResult } from '../shared/ipc-protocol';
import type { IpcDispatcher } from './ipc-dispatcher';
import type { Logger } from './logger';
import { siteOf } from './ui-url';

const safeSiteOf = (url: string): string => {
  try {
    return siteOf(new URL(url));
  } catch {
    return 'unknown';
  }
};

/** Routes every renderer call through the dispatcher. Only Offtab's own pages may call. */
export const registerIpc = (
  dispatcher: IpcDispatcher,
  isOfftabUrl: (url: string) => boolean,
  logger: Logger,
): void => {
  ipcMain.handle(
    IPC_INVOKE_CHANNEL,
    async (event, channel: unknown, request: unknown): Promise<IpcResult<unknown>> => {
      const url = event.senderFrame?.url ?? '';
      if (!isOfftabUrl(url)) {
        logger.warn("Rejected a call from a page that isn't Offtab's", { site: safeSiteOf(url) });
        return { ok: false, error: { code: 'FORBIDDEN_CALLER', message: 'Caller not allowed.' } };
      }
      return dispatcher.dispatch({ kind: 'page', site: siteOf(new URL(url)) }, channel, request);
    },
  );
};
