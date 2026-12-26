import { z } from 'zod';
import type { IpcFailure } from '../shared/ipc-protocol';

/** Change this when an older client could no longer be understood. */
export const APP_CALL_VERSION = 1;

/** A call from an app's process: one line of JSON. */
export const appCallSchema = z.object({
  version: z.number(),
  /** Chosen by the app, to match the reply to the call. */
  id: z.number(),
  token: z.string(),
  method: z.string(),
  params: z.unknown().optional(),
});

/** The reply, also one line. `id` is `null` when the call couldn't be read. */
export type AppCallReply =
  | { readonly id: number; readonly result: unknown }
  | { readonly id: number | null; readonly error: IpcFailure };
