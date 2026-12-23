import { contextBridge, ipcRenderer } from 'electron';
import type { IpcChannel, IpcRequestArgs, IpcResponse } from '../shared/ipc-contract';
import { IPC_INVOKE_CHANNEL } from '../shared/ipc-protocol';
import type { IpcResult } from '../shared/ipc-protocol';

const invoke = async <C extends IpcChannel>(
  channel: C,
  ...args: IpcRequestArgs<C>
): Promise<IpcResponse<C>> => {
  const result = (await ipcRenderer.invoke(IPC_INVOKE_CHANNEL, channel, args[0])) as IpcResult<
    IpcResponse<C>
  >;
  if (result.ok) return result.value;
  throw new Error(`${result.error.code}: ${result.error.message}`);
};

const offtab = { invoke } as const;

export type OfftabApi = typeof offtab;

contextBridge.exposeInMainWorld('offtab', offtab);
