import { z } from 'zod';
import { THEMES } from './theme';

/** Every IPC channel the renderer can call, with its request and response schemas. */
export const ipcContract = {
  'app.getInfo': {
    request: z.undefined(),
    response: z.object({ name: z.string(), version: z.string(), platform: z.string() }),
  },
  'window.minimize': { request: z.undefined(), response: z.undefined() },
  'window.toggleMaximize': { request: z.undefined(), response: z.undefined() },
  'window.close': { request: z.undefined(), response: z.undefined() },
  'window.getState': {
    request: z.undefined(),
    response: z.object({ isMaximized: z.boolean() }),
  },
  'ui.getState': {
    request: z.undefined(),
    response: z.object({ sidebarCollapsed: z.boolean(), theme: z.enum(THEMES) }),
  },
  'ui.setSidebarCollapsed': {
    request: z.object({ collapsed: z.boolean() }),
    response: z.undefined(),
  },
  'ui.setTheme': { request: z.object({ theme: z.enum(THEMES) }), response: z.undefined() },
} as const;

export type IpcContract = typeof ipcContract;
export type IpcChannel = keyof IpcContract;
export type IpcRequest<C extends IpcChannel> = z.input<IpcContract[C]['request']>;
export type IpcResponse<C extends IpcChannel> = z.output<IpcContract[C]['response']>;

/** Arguments after the channel name: none when the request is `undefined`. */
export type IpcRequestArgs<C extends IpcChannel> =
  IpcRequest<C> extends undefined ? [] : [request: IpcRequest<C>];
