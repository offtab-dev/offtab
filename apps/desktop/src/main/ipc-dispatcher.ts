import type { z } from 'zod';
import { OfftabError } from '../shared/errors';
import { APP_CHANNELS, ipcContract } from '../shared/ipc-contract';
import type { IpcChannel, IpcResponse } from '../shared/ipc-contract';
import type { IpcResult } from '../shared/ipc-protocol';

/** Who made a call. Permissions are checked against this. */
export type IpcCaller =
  /** One of Offtab's own pages. `site` is its scheme and host, for example `offtab://ui`. */
  | { readonly kind: 'page'; readonly site: string }
  /** An app's own process, such as its backend. */
  | { readonly kind: 'app'; readonly name: string };

/** Handlers for channels that return nothing may return `void`. */
type HandlerResult<T> = [T] extends [undefined] ? void | Promise<void> : T | Promise<T>;

export type IpcHandler<C extends IpcChannel> = (
  request: z.output<(typeof ipcContract)[C]['request']>,
  caller: IpcCaller,
) => HandlerResult<IpcResponse<C>>;

type AnyHandler = (request: unknown, caller: IpcCaller) => unknown;

/** Where validation failed and why, without the values, which may hold secrets. */
const issuesOf = (error: z.ZodError) =>
  error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));

const isChannel = (value: unknown): value is IpcChannel => {
  return typeof value === 'string' && Object.hasOwn(ipcContract, value);
};

const failure = (code: string, message: string): IpcResult<never> => {
  return { ok: false, error: { code, message } };
};

export interface IpcRejection {
  readonly channel: string;
  readonly code: string;
  readonly caller: IpcCaller;
  /** The error a handler threw, or the validation issues. Never the request itself. */
  readonly cause?: unknown;
}

/** Throws an `OfftabError` if the caller may not make this call. */
export type AccessCheck = (caller: IpcCaller, channel: IpcChannel, request: unknown) => void;

const MAX_CHANNEL_LENGTH = 100;

/** The single entry point for IPC calls: checks the channel, request, permission and response. */
export class IpcDispatcher {
  private readonly handlers = new Map<IpcChannel, AnyHandler>();

  /** `onReject` hears about every failed call, for logging. */
  constructor(
    private readonly checkAccess: AccessCheck,
    private readonly onReject: (rejection: IpcRejection) => void = () => undefined,
  ) {}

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
    const reject = (code: string, message: string, cause?: unknown): IpcResult<unknown> => {
      const name = String(channel).slice(0, MAX_CHANNEL_LENGTH);
      this.onReject({ channel: name, code, caller, ...(cause === undefined ? {} : { cause }) });
      return failure(code, message);
    };

    if (!isChannel(channel))
      return reject('UNKNOWN_CHANNEL', `Unknown channel: ${String(channel)}`);

    if (caller.kind === 'app' && !APP_CHANNELS.has(channel)) {
      return reject('FORBIDDEN_CHANNEL', `Apps can't call ${channel}.`);
    }

    const handler = this.handlers.get(channel);
    if (!handler) return reject('NO_HANDLER', `No handler for ${channel}.`);

    const { request: requestSchema, response: responseSchema } = ipcContract[channel];
    const parsedRequest = requestSchema.safeParse(request);
    if (!parsedRequest.success) {
      return reject(
        'INVALID_REQUEST',
        `Invalid request for ${channel}.`,
        issuesOf(parsedRequest.error),
      );
    }

    let response: unknown;
    try {
      this.checkAccess(caller, channel, parsedRequest.data);
      response = await handler(parsedRequest.data, caller);
    } catch (error) {
      if (error instanceof OfftabError) return reject(error.code, error.message, error);
      return reject('INTERNAL_ERROR', `${channel} failed.`, error);
    }

    const parsedResponse = responseSchema.safeParse(response);
    if (!parsedResponse.success) {
      return reject('INVALID_RESPONSE', `${channel} failed.`, issuesOf(parsedResponse.error));
    }
    return { ok: true, value: parsedResponse.data };
  }
}
