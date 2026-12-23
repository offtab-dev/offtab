/** The one Electron IPC channel. Every call names a contract channel inside it. */
export const IPC_INVOKE_CHANNEL = 'offtab:invoke';

export interface IpcFailure {
  readonly code: string;
  readonly message: string;
}

export type IpcResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: IpcFailure };
