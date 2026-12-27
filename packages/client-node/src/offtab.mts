import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { callOfftab } from './call-offtab.mts';

export { OfftabError } from './call-offtab.mts';

const MAX_AGE_SECONDS = 60;
const MS_PER_SECOND = 1000;
/** `{timestamp}:{signature}` */
const HEADER = /^([0-9]{1,12}):([0-9a-f]{64})$/;

/** Part of Node's `IncomingMessage`. */
export interface BackendRequest {
  readonly method?: string | undefined;
  /** The path and query, exactly as they arrived. */
  readonly url?: string | undefined;
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
}

/**
 * Whether Offtab sent a request. `body` is the whole body as it arrived, before it's parsed.
 * Always false when the backend wasn't started by Offtab.
 */
export const isFromOfftab = (
  { method = '', url = '', headers }: BackendRequest,
  body: Uint8Array | string = '',
): boolean => {
  const secret = process.env.OFFTAB_SECRET;
  const [, timestamp, signature] = HEADER.exec(String(headers['x-offtab-proxy'])) ?? [];
  if (!secret || timestamp === undefined || signature === undefined) return false;
  if (Math.abs(Date.now() / MS_PER_SECOND - Number(timestamp)) > MAX_AGE_SECONDS) return false;

  const bodyHash = createHash('sha256').update(body).digest('hex');
  const message = [timestamp, method, url, bodyHash].join(':');
  const expected = createHmac('sha256', secret).update(message).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
};

export interface OfftabInfo {
  readonly name: string;
  readonly version: string;
  /** Node's name for the system: `linux`, `darwin` or `win32`. */
  readonly platform: string;
}

/** Which Offtab this is. Like every call, it throws an `OfftabError` if it fails. */
export const getOfftabInfo = async (): Promise<OfftabInfo> =>
  (await callOfftab('app.getInfo')) as OfftabInfo;
