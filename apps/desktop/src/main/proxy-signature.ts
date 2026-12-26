import { createHash, createHmac } from 'node:crypto';

/** Proves to a backend that a request came through Offtab. */
export const PROXY_HEADER = 'X-Offtab-Proxy';

export interface SignedParts {
  /** Seconds since 1970. */
  readonly timestamp: number;
  /** In capitals. */
  readonly method: string;
  /** The path and query, exactly as sent, such as `/api/scores?team=8`. */
  readonly target: string;
  readonly body: Uint8Array;
}

/** The header's value: the timestamp, then an HMAC-SHA256 of everything that matters. */
export const signRequest = (
  secret: string,
  { timestamp, method, target, body }: SignedParts,
): string => {
  const bodyHash = createHash('sha256').update(body).digest('hex');
  const message = [timestamp, method, target, bodyHash].join(':');
  const signature = createHmac('sha256', secret).update(message).digest('hex');
  return `${String(timestamp)}:${signature}`;
};
