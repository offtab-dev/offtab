import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkForever } from './check-forever.js';
import { createPullRequestCheck } from './pull-request-check.js';

const MINUTE_MS = 60_000;
const NOTHING = { hasToken: false, login: null, pullRequests: [], checkedAt: null, problem: null };

let config;
let token;
let data;
let answer;
let fetch;
let offtab;

beforeEach(() => {
  config = { minutesBetweenChecks: 3, hasAlerts: true };
  token = 'secret-token';
  data = new Map();
  answer = JSON.parse(readFileSync(new URL('example-answer.json', import.meta.url), 'utf8'));
  fetch = vi.fn(async () => Response.json(answer));
  vi.stubGlobal('fetch', fetch);
  vi.useFakeTimers({ now: new Date('2026-12-27T15:30:00Z') });
  offtab = {
    getAppConfig: async () => config,
    getSecret: async (key) => (key === 'github-token' ? token : null),
    getData: async (key) => JSON.parse(data.get(key) ?? 'null'),
    setData: async (key, value) => void data.set(key, JSON.stringify(value)),
    setBadge: vi.fn(async () => undefined),
    notify: vi.fn(async () => undefined),
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const approve = (number) => {
  const pullRequest = answer.data.search.nodes.find((node) => node.number === number);
  Object.assign(pullRequest, { reviewDecision: 'APPROVED', mergeStateStatus: 'CLEAN' });
};

it('says once when one becomes ready, with a link, even across restarts', async () => {
  await createPullRequestCheck(offtab).check();
  expect(offtab.notify).not.toHaveBeenCalled();
  expect(offtab.setBadge).toHaveBeenLastCalledWith(2);

  approve(482);
  // A new one has forgotten everything that isn't saved, as after a restart.
  await createPullRequestCheck(offtab).check();
  await createPullRequestCheck(offtab).check();
  expect(offtab.notify.mock.calls).toEqual([
    [
      {
        title: 'Ready to merge: web-app #482',
        body: 'Add dark mode to settings page',
        link: 'https://github.com/dev-sam/web-app/pull/482',
      },
    ],
  ]);
  expect(offtab.setBadge).toHaveBeenLastCalledWith(3);
});

it('sends nothing while alerts are off, or about that time once they are on', async () => {
  const { check } = createPullRequestCheck(offtab);
  await check();
  config.hasAlerts = false;
  approve(482);
  await check();
  config.hasAlerts = true;
  await check();
  expect(offtab.notify).not.toHaveBeenCalled();
});

it('asks nothing without a token, and forgets the results when it is removed', async () => {
  const { check, getResults } = createPullRequestCheck(offtab);
  token = null;
  expect(await check()).toBe(3 * MINUTE_MS);
  expect(fetch).not.toHaveBeenCalled();
  expect(getResults()).toEqual(NOTHING);

  token = 'secret-token';
  await check();
  expect(getResults()).toMatchObject({ hasToken: true, login: 'dev-sam', checkedAt: Date.now() });
  expect(getResults().pullRequests).toHaveLength(6);
  token = null;
  await check();
  expect(getResults()).toEqual(NOTHING);
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
});

it('says so when GitHub refuses the first token', async () => {
  const { check, getResults } = createPullRequestCheck(offtab);
  fetch.mockResolvedValueOnce(new Response('', { status: 401 }));
  const problem = "GitHub didn't accept the token. It may be wrong, or have expired.";
  await expect(check()).rejects.toThrow(problem);
  expect(getResults()).toEqual({ ...NOTHING, hasToken: true, problem });
});

it('logs a check that fails, keeps the last results, and tries again', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const { check, getResults } = createPullRequestCheck(offtab);
  checkForever(check);
  await vi.advanceTimersByTimeAsync(0);
  fetch.mockResolvedValueOnce(new Response('', { status: 502 }));
  await vi.advanceTimersByTimeAsync(3 * MINUTE_MS);
  const problem = 'GitHub answered with an error (502).';
  expect(log.mock.calls).toEqual([[`Couldn't check GitHub: ${problem}\n`]]);
  expect(getResults()).toMatchObject({ login: 'dev-sam', problem });
  expect(getResults().pullRequests).toHaveLength(6);

  await vi.advanceTimersByTimeAsync(3 * MINUTE_MS);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(getResults().problem).toBeNull();
});

it('logs an alert that is refused, without showing a problem', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  offtab.notify.mockRejectedValue(new Error('Notifications are off.'));
  const { check, getResults } = createPullRequestCheck(offtab);
  await check();
  approve(482);
  expect(await check()).toBe(3 * MINUTE_MS);
  expect(log.mock.calls).toEqual([["Couldn't send an alert: Notifications are off.\n"]]);
  expect(getResults().problem).toBeNull();
});

it('checks as often as the settings say, from when they change', async () => {
  const checkNow = checkForever(createPullRequestCheck(offtab).check);
  await vi.advanceTimersByTimeAsync(MINUTE_MS);
  config.minutesBetweenChecks = 10;
  await checkNow();
  expect(fetch).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(10 * MINUTE_MS - 1);
  expect(fetch).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('waits for a check that started after it was asked for', async () => {
  const finish = [];
  const check = vi.fn(() => new Promise((resolve) => finish.push(resolve)));
  const checkNow = checkForever(check);
  let isDone = false;
  const ask = async () => {
    await checkNow();
    isDone = true;
  };
  const asked = ask();
  finish[0](MINUTE_MS);
  await vi.advanceTimersByTimeAsync(0);
  expect(check).toHaveBeenCalledTimes(2);
  expect(isDone).toBe(false);
  finish[1](MINUTE_MS);
  await asked;
  expect(isDone).toBe(true);
});
