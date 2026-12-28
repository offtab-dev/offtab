import { createHash, createHmac } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { IncomingMessage, RequestListener, Server } from 'node:http';
import { buffer } from 'node:stream/consumers';
import { afterEach, expect, it, vi } from 'vitest';
import { answerApiRequest } from './app-api';
import type { BackendConnection } from './backend-process';

const SECRET = 'a secret';
let server: Server | undefined;

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
  server = undefined;
});

const listen = async (listener: RequestListener): Promise<BackendConnection> => {
  server = createServer(listener);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('No port');
  return { port: address.port, secret: SECRET };
};

const ask = async (
  path: string,
  connection: BackendConnection | undefined,
  options?: RequestInit,
): Promise<Response> => {
  const answer = await answerApiRequest(new Request(`offtab://apps/${path}`, options), {
    findAppFolder: (name) => (name === 'hello' ? '/apps/hello' : undefined),
    connectionTo: () => Promise.resolve(connection),
  });
  if (!answer) throw new Error('Not an API request');
  return answer;
};

it('passes on the request, with a signature the backend can check', async () => {
  let seen: { readonly request: IncomingMessage; readonly body: Buffer } | undefined;
  const connection = await listen((request, response) => {
    const reply = async (): Promise<void> => {
      seen = { request, body: await buffer(request) };
      response.writeHead(201, { 'X-Score': '1-0', 'Set-Cookie': ['a=1', 'b=2'] }).end('Goal');
    };
    void reply();
  });
  const answer = await ask('hello/api/goals%20for/8?name=a%2Fb&x', connection, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Offtab-Proxy': 'forged' },
    body: '{"by":"Zara"}',
  });
  expect([answer.status, await answer.text()]).toEqual([201, 'Goal']);
  expect(answer.headers.get('X-Score')).toBe('1-0');

  const { method, url, headers } = seen?.request ?? {};
  expect([method, url]).toEqual(['POST', '/api/goals%20for/8?name=a%2Fb&x']);
  expect(headers).toMatchObject({ 'content-type': 'application/json', 'content-length': '13' });
  expect(seen?.body.toString()).toBe('{"by":"Zara"}');

  // Worked out here from scratch, as a backend would.
  const [timestamp = '', signature] = String(headers?.['x-offtab-proxy']).split(':');
  expect(Math.abs(Date.now() / 1000 - Number(timestamp))).toBeLessThan(5);
  const bodyHash = createHash('sha256').update('{"by":"Zara"}').digest('hex');
  const message = `${timestamp}:POST:/api/goals%20for/8?name=a%2Fb&x:${bodyHash}`;
  expect(signature).toBe(createHmac('sha256', SECRET).update(message).digest('hex'));
});

it('passes on a stream as it arrives, and stops it when the page stops reading', async () => {
  const onClose = vi.fn();
  const connection = await listen((_request, response) => {
    response.write('first');
    response.on('close', onClose);
  });
  const reader = (await ask('hello/api/live', connection)).body?.getReader();
  const chunk: { readonly value?: Uint8Array } | undefined = await reader?.read();
  expect(new TextDecoder().decode(chunk?.value)).toBe('first');
  expect(onClose).not.toHaveBeenCalled();
  await reader?.cancel();
  await vi.waitFor(() => {
    expect(onClose).toHaveBeenCalledOnce();
  });
});

it('reports a stream that the backend breaks off', async () => {
  const connection = await listen((_request, response) => {
    response.write('first');
    setTimeout(() => response.destroy(), 50);
  });
  const answer = await ask('hello/api/live', connection);
  await expect(answer.text()).rejects.toThrow();
});

it('passes on an answer with no body', async () => {
  const connection = await listen((_request, response) => response.writeHead(204).end());
  const answer = await ask('hello/api/goals/1', connection, { method: 'DELETE' });
  expect([answer.status, answer.body]).toEqual([204, null]);
});

it('says when the backend is down or drops the request', async () => {
  const dropping = await listen((request) => request.socket.destroy());
  for (const connection of [undefined, dropping, { port: 1, secret: SECRET }]) {
    const answer = await ask('hello/api/scores', connection);
    expect(answer.status).toBe(503);
    expect(await answer.json()).toEqual({
      code: 'BACKEND_UNAVAILABLE',
      message: "The backend isn't running. See ~/.offtab/logs/apps/hello.log.",
    });
  }
});

it("only answers for an app that's on, and only under /api/", async () => {
  expect((await ask('other/api/scores', undefined)).status).toBe(404);
  await expect(ask('hello/ui/api/scores', undefined)).rejects.toThrow('Not an API request');
});
