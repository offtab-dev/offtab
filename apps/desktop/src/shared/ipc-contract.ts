import { z } from 'zod';

/** Every IPC channel the renderer can call, with its request and response schemas. */
export const ipcContract = {
  'app.getInfo': {
    request: z.undefined(),
    response: z.object({ name: z.string(), version: z.string(), platform: z.string() }),
  },
} as const;

export type IpcContract = typeof ipcContract;
export type IpcChannel = keyof IpcContract;
export type IpcRequest<C extends IpcChannel> = z.input<IpcContract[C]['request']>;
export type IpcResponse<C extends IpcChannel> = z.output<IpcContract[C]['response']>;

/** Arguments after the channel name: none when the request is `undefined`. */
export type IpcRequestArgs<C extends IpcChannel> =
  IpcRequest<C> extends undefined ? [] : [request: IpcRequest<C>];
