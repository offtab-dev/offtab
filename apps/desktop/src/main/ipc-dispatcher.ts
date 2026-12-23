import type { z } from 'zod';
import { OfftabError } from '../shared/errors';
import { ipcContract } from '../shared/ipc-contract';
import type { IpcChannel, IpcResponse } from '../shared/ipc-contract';
import type { IpcResult } from '../shared/ipc-protocol';

/** Who made a call. Feature 09 checks permissions against this. */
export interface IpcCaller {
  /** Scheme and host of the calling page, for example `offtab://ui`. */
  readonly site: string;
}

/** Handlers for channels that return nothing may return `void`. */
type HandlerResult<T> = T extends undefined ? void | Promise<void> : T | Promise<T>;

export type IpcHandler<C extends IpcChannel> = (
  request: z.output<(typeof ipcContract)[C]['request']>,
  caller: IpcCaller,
) => HandlerResult<IpcResponse<C>>;

type AnyHandler = (request: unknown, caller: IpcCaller) => unknown;

const isChannel = (value: unknown): value is IpcChannel => {
  return typeof value === 'string' && Object.hasOwn(ipcContract, value);
};

const failure = (code: string, message: string): IpcResult<never> => {
  return { ok: false, error: { code, message } };
};

/** The single entry point for IPC calls: checks the channel, request, handler and response. */
export class IpcDispatcher {
  private readonly handlers = new Map<IpcChannel, AnyHandler>();

  handle<C extends IpcChannel>(channel: C, handler: IpcHandler<C>): void {
    if (this.handlers.has(channel)) {
      throw new OfftabError('IPC_DUPLICATE_HANDLER', `A handler for ${channel} already exists.`);
    }
    this.handlers.set(channel, handler as AnyHandler);
  }

  async dispatch(
    caller: IpcCaller,
    channel: unknown,
    request: unknown,
  ): Promise<IpcResult<unknown>> {
    if (!isChannel(channel))
      return failure('UNKNOWN_CHANNEL', `Unknown channel: ${String(channel)}`);

    const handler = this.handlers.get(channel);
    if (!handler) return failure('NO_HANDLER', `No handler for ${channel}.`);

    const { request: requestSchema, response: responseSchema } = ipcContract[channel];
    const parsedRequest = requestSchema.safeParse(request);
    if (!parsedRequest.success) {
      return failure('INVALID_REQUEST', `Invalid request for ${channel}.`);
    }

    let response: unknown;
    try {
      response = await handler(parsedRequest.data, caller);
    } catch (error) {
      if (error instanceof OfftabError) return failure(error.code, error.message);
      return failure('INTERNAL_ERROR', `${channel} failed.`);
    }

    const parsedResponse = responseSchema.safeParse(response);
    if (!parsedResponse.success) return failure('INVALID_RESPONSE', `${channel} failed.`);
    return { ok: true, value: parsedResponse.data };
  }
}
