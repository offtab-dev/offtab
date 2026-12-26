import { once } from 'node:events';
import { request as httpRequest } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { BACKEND_HOST } from './backend-port';
import type { BackendConnection } from './backend-process';
import { PROXY_HEADER, signRequest } from './proxy-signature';

const MS_PER_SECOND = 1000;
const NO_CONTENT = 204;
const RESET_CONTENT = 205;
const NOT_MODIFIED = 304;
/** These have no body, and `Response` refuses one. */
const EMPTY_STATUSES = new Set([NO_CONTENT, RESET_CONTENT, NOT_MODIFIED]);
/** These describe one connection, so each side of the proxy has its own. */
const CONNECTION_HEADERS = new Set([
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

const withoutConnectionHeaders = <T>(headers: Iterable<readonly [string, T]>) =>
  [...headers].filter(([name]) => !CONNECTION_HEADERS.has(name.toLowerCase()));

const toResponse = (incoming: IncomingMessage): Response => {
  const headers = new Headers();
  for (const [name, values] of withoutConnectionHeaders(Object.entries(incoming.headersDistinct))) {
    for (const value of values ?? []) headers.append(name, value);
  }
  const status = incoming.statusCode ?? 0;
  if (EMPTY_STATUSES.has(status)) {
    incoming.resume();
    return new Response(null, { status, headers });
  }
  // Passed on as it arrives, so a page can follow a stream. Stops when the page stops reading.
  return new Response(Readable.toWeb(incoming) as ReadableStream<Uint8Array>, { status, headers });
};

/** Sends a page's request to its app's backend, signed. Fails if the backend can't be reached. */
export const sendToBackend = async (
  request: Request,
  target: string,
  { port, secret }: BackendConnection,
): Promise<Response> => {
  const method = request.method.toUpperCase();
  const body = Buffer.from(await request.arrayBuffer());
  const timestamp = Math.floor(Date.now() / MS_PER_SECOND);

  // Node's `fetch` gives up on a stream that's quiet for 5 minutes, so this doesn't use it.
  const outgoing = httpRequest({
    host: BACKEND_HOST,
    port,
    method,
    path: target,
    agent: false,
    headers: {
      ...Object.fromEntries(withoutConnectionHeaders(request.headers)),
      // Nothing unpacks a compressed answer on its way to the page.
      'accept-encoding': 'identity',
      'content-length': body.length,
      [PROXY_HEADER.toLowerCase()]: signRequest(secret, { timestamp, method, target, body }),
    },
  });
  // `once` reports an error before the answer, and the answer's own stream reports a later one.
  outgoing.on('error', () => undefined);
  outgoing.end(body);
  const [incoming] = (await once(outgoing, 'response')) as [IncomingMessage];
  return toResponse(incoming);
};
