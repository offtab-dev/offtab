import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getPullRequests } from './github.js';

const TOKEN = 'secret-token';
const readExample = () =>
  JSON.parse(readFileSync(new URL('example-answer.json', import.meta.url), 'utf8'));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-27T15:30:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const answerWith = (body, init) => {
  const fetch = vi.fn(async () => new Response(JSON.stringify(body), init));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

it('gives the open pull requests, and whose they are', async () => {
  const fetch = answerWith(readExample());
  const { login, pullRequests } = await getPullRequests(TOKEN);
  expect(login).toBe('dev-sam');
  expect(pullRequests[0]).toEqual({
    id: 'PR_214',
    url: 'https://github.com/dev-sam/shop-api/pull/214',
    repository: 'shop-api',
    number: 214,
    title: 'Fix checkout bug when basket is empty',
    approvals: 2,
    state: 'ready',
  });
  expect(pullRequests.map(({ number, state }) => [number, state])).toEqual([
    [214, 'ready'],
    [482, 'waitingForReviews'],
    [318, 'checksFailing'],
    [77, 'changesRequested'],
    [209, 'draft'],
    [12, 'ready'],
  ]);
  const [url, { headers }] = fetch.mock.calls[0];
  expect(url).toBe('https://api.github.com/graphql');
  expect(headers.Authorization).toBe(`Bearer ${TOKEN}`);
});

const path = ['search', 'nodes', 0, 'statusCheckRollup'];

it("works when the token can't read checks", async () => {
  const answer = readExample();
  for (const node of answer.data.search.nodes) node.statusCheckRollup = null;
  answerWith({ ...answer, errors: [{ type: 'FORBIDDEN', path, message: 'Not accessible' }] });
  const { pullRequests } = await getPullRequests(TOKEN);
  expect(pullRequests[0].state).toBe('ready');
  expect(pullRequests[2].state).toBe('blocked');
});

const RESET = { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798386000' };

it.each([
  ['a bad token', 401, {}, "GitHub didn't accept the token. It may be wrong, or have expired."],
  ["the hour's limit", 403, RESET, 'GitHub has had too many requests. Try again in 10 minutes.'],
  ['a short limit', 429, { 'retry-after': '60' }, 'Try again in 1 minute.'],
  ['another refusal', 403, {}, 'GitHub answered with an error (403).'],
  ['a fault', 502, {}, 'GitHub answered with an error (502).'],
])('gives a clear message for %s', async (_name, status, headers, message) => {
  answerWith({ message: 'Something from GitHub' }, { status, headers });
  await expect(getPullRequests(TOKEN)).rejects.toThrow(message);
});

it.each([
  [{ type: 'RATE_LIMITED' }, 'GitHub has had too many requests. Try again in 10 minutes.'],
  [{ type: 'FORBIDDEN', path: ['search'] }, "The token can't read pull requests."],
  [{ message: 'Something broke' }, 'GitHub answered with an error: Something broke'],
])('gives a clear message for the GraphQL error %j', async (error, message) => {
  answerWith({ data: null, errors: [error] }, { headers: RESET });
  await expect(getPullRequests(TOKEN)).rejects.toThrow(message);
});

it('gives a clear message when it cannot reach or read GitHub', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));
  await expect(getPullRequests(TOKEN)).rejects.toThrow("Couldn't reach GitHub.");
  vi.stubGlobal('fetch', async () => new Response('<html>'));
  await expect(getPullRequests(TOKEN)).rejects.toThrow("Merge Ready can't read GitHub's answer.");
  answerWith({ data: null });
  await expect(getPullRequests(TOKEN)).rejects.toThrow("Merge Ready can't read GitHub's answer.");
});
