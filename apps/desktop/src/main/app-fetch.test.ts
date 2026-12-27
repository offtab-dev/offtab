import { beforeEach, expect, it } from 'vitest';
import { OfftabError } from '../shared/errors';
import type { WebRequest } from '../shared/web-request';
import { createAppFetch } from './app-fetch';
import type { Reply } from './send-request';

const OK: Reply = {
  kind: 'answer',
  answer: { status: 200, statusText: 'OK', headers: [], body: new Uint8Array() },
};
const POST: WebRequest = {
  url: 'https://a.com/start',
  method: 'POST',
  headers: [
    ['authorization', 'Bearer abc'],
    ['content-type', 'text/plain'],
    ['x-team', 'Everton'],
  ],
  body: new Uint8Array([1]),
};

let replies: Reply[];
let sent: WebRequest[];

const appFetch = createAppFetch({
  checkHost: (_name, { hostname }) => {
    if (hostname === 'evil.com') throw new OfftabError('PERMISSION_DENIED', 'No.');
  },
  send: (request) => {
    sent.push(request);
    const reply = replies.shift();
    return reply ? Promise.resolve(reply) : Promise.reject(new Error('net::ERR_FAILED'));
  },
});

const redirectTo = (url: string, method = 'POST'): Reply => ({ kind: 'redirect', method, url });

beforeEach(() => {
  replies = [];
  sent = [];
});

it('sends nothing to a host the app may not connect to, even after a redirect', async () => {
  const denied = { code: 'PERMISSION_DENIED' };
  await expect(appFetch('hello', { ...POST, url: 'https://evil.com' })).rejects.toMatchObject(
    denied,
  );
  expect(sent).toEqual([]);
  replies = [redirectTo('https://evil.com/'), OK];
  await expect(appFetch('hello', POST)).rejects.toMatchObject(denied);
  expect(sent).toEqual([POST]);
});

it('keeps the request the same when the site redirects to itself', async () => {
  replies = [redirectTo('https://a.com/end'), OK];
  await appFetch('hello', POST);
  expect(sent[1]).toEqual({ ...POST, url: 'https://a.com/end' });
});

it.each(['https://b.com/', 'http://a.com/'])("doesn't pass authorization on to %s", async (url) => {
  replies = [redirectTo(url), OK];
  await appFetch('hello', POST);
  expect(sent[1]).toEqual({ ...POST, url, headers: POST.headers.slice(1) });
});

it('drops the body when a redirect changes the method', async () => {
  replies = [redirectTo('https://a.com/end', 'GET'), OK];
  await appFetch('hello', POST);
  expect(sent[1]).toMatchObject({ method: 'GET', body: new Uint8Array() });
  expect(sent[1]?.headers.map(([name]) => name)).toEqual(['authorization', 'x-team']);
});

it('gives up on endless redirects, and names a host it cannot reach', async () => {
  replies = Array.from({ length: 50 }, () => redirectTo('https://a.com/'));
  await expect(appFetch('hello', POST)).rejects.toThrow('too many times');
  replies = [];
  await expect(appFetch('hello', POST)).rejects.toThrow("Couldn't connect to a.com.");
});
