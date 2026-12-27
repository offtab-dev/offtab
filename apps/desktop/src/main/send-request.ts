import { buffer } from 'node:stream/consumers';
import type { Readable } from 'node:stream';
import { net } from 'electron';
import type { IncomingMessage } from 'electron';
import type { WebAnswer, WebRequest } from '../shared/web-request';

export type Reply =
  | { readonly kind: 'answer'; readonly answer: WebAnswer }
  | { readonly kind: 'redirect'; readonly method: string; readonly url: string };

const readAnswer = async (response: IncomingMessage): Promise<Reply> => {
  const headers = Object.entries(response.headers).flatMap(([name, value]) =>
    [value].flat().map((each): [string, string] => [name, each]),
  );
  // Electron's type leaves out that it's a stream.
  const body = new Uint8Array(await buffer(response as unknown as Readable));
  const { statusCode: status, statusMessage: statusText } = response;
  return { kind: 'answer', answer: { status, statusText, headers, body } };
};

/** Sends one request through the system's proxy, without cookies. Doesn't follow redirects. */
export const sendRequest = ({ url, method, headers, body }: WebRequest): Promise<Reply> =>
  new Promise((resolve, reject) => {
    const request = net.request({
      url,
      method,
      headers: Object.fromEntries(headers),
      redirect: 'manual',
      credentials: 'omit',
      cache: 'no-store',
    });
    request.on('redirect', (_status, nextMethod, nextUrl) => {
      resolve({ kind: 'redirect', method: nextMethod, url: nextUrl });
      request.abort();
    });
    request.on('response', (response) => {
      resolve(readAnswer(response));
    });
    request.on('error', reject);
    request.end(Buffer.from(body));
  });
