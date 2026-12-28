import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkForever } from './check-forever.js';
import { createMatchCheck } from './match-check.js';
import { createSourcePicker } from './source-picker.js';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const EVERTON = 11;
const MAN_UTD = 1;

const readDefaults = () => {
  const { setup } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  const { properties } = setup.configSchema;
  return Object.fromEntries(Object.entries(properties).map(([key, each]) => [key, each.default]));
};

const recorded = (name) =>
  JSON.parse(readFileSync(new URL(`recorded/${name}.json`, import.meta.url), 'utf8'));

let config;
let data;
let sent;
let badges;
let notify;
let fixtures;

/** A new one has forgotten everything that isn't saved, as after a restart. */
const start = () => {
  const getAppConfig = async () => config;
  return createMatchCheck({
    pickSource: createSourcePicker({ getAppConfig }),
    getAppConfig,
    getData: async (key) => JSON.parse(data.get(key) ?? 'null'),
    setData: async (key, value) => void data.set(key, JSON.stringify(value)),
    setBadge: async (badge) => void badges.push(badge),
    notify,
  });
};

beforeEach(() => {
  config = readDefaults();
  data = new Map();
  sent = [];
  badges = [];
  notify = async ({ title, body }) => void sent.push(`${title}: ${body}`);
  fixtures = recorded('fixtures');
  vi.useFakeTimers({ now: new Date('2026-12-27T12:00:00Z') });
  vi.stubGlobal('fetch', async (url) =>
    Response.json(url.includes('/fixtures/') ? fixtures : recorded('bootstrap-static')),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('says everything once, in order, in a replay of the demo', async () => {
  config.source = 'demo';
  checkForever(start());
  await vi.advanceTimersByTimeAsync(12 * MINUTE_MS);
  expect(sent).toEqual([
    'Starting soon: Everton v Liverpool kicks off in 1 minute.',
    'Kick-off: Everton v Liverpool',
    'Goal for Everton: Everton 1-0 Liverpool. Scored by Beto.',
    'Goal for Liverpool: Everton 1-1 Liverpool. Scored by Mac Allister.',
    'Goal for Liverpool: Everton 1-2 Liverpool. Scored by Salah.',
    'Goal for Everton: Everton 2-2 Liverpool. Scored by Tarkowski.',
    'Full time: Everton 2-2 Liverpool',
  ]);
  const changes = badges.filter((badge, index) => badge !== badges[index - 1]);
  expect(changes).toEqual([0, 'Live', 0]);
});

/** Man Utd v Nott'm Forest, which kicks off at 16:30. */
const changeMatch = (changes) => {
  Object.assign(
    fixtures.find(({ id }) => id === 168),
    changes,
  );
};

it('checks every 2 minutes from 65 minutes before a match until it ends', async () => {
  config.team = MAN_UTD;
  const check = start();
  expect(await check()).toBe(HOUR_MS);
  // Just in time for the 65 minutes, so "starting soon" is never late.
  vi.setSystemTime(new Date('2026-12-27T15:05:00Z'));
  expect(await check()).toBe(20 * MINUTE_MS);
  vi.setSystemTime(new Date('2026-12-27T15:25:00Z'));
  expect(await check()).toBe(2 * MINUTE_MS);
  expect(sent).toEqual([]);

  vi.setSystemTime(new Date('2026-12-27T17:30:00Z'));
  changeMatch({ started: true, minutes: 45, team_h_score: 0, team_a_score: 0 });
  expect(await check()).toBe(2 * MINUTE_MS);
  vi.setSystemTime(new Date('2026-12-27T18:30:00Z'));
  changeMatch({ finished_provisional: true, minutes: 90 });
  expect(await check()).toBe(HOUR_MS);
  expect(sent).toEqual(["Full time: Man Utd 0-0 Nott'm Forest"]);
});

it("doesn't repeat itself after a restart", async () => {
  config.team = MAN_UTD;
  vi.setSystemTime(new Date('2026-12-27T16:00:00Z'));
  await start()();
  expect(sent).toHaveLength(1);
  await start()();
  vi.setSystemTime(new Date('2026-12-27T16:40:00Z'));
  changeMatch({ started: true, minutes: 9, team_h_score: 1, team_a_score: 0 });
  await start()();
  expect(sent).toHaveLength(3);
  await start()();
  expect(sent).toEqual([
    "Starting soon: Man Utd v Nott'm Forest kicks off in 30 minutes.",
    "Kick-off: Man Utd v Nott'm Forest",
    "Goal for Man Utd: Man Utd 1-0 Nott'm Forest",
  ]);
});

it('logs each alert that is refused, and carries on', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  config.team = MAN_UTD;
  notify = async () => {
    throw new Error('Notifications are off.');
  };
  vi.setSystemTime(new Date('2026-12-27T16:00:00Z'));
  await start()();
  expect(log.mock.calls).toEqual([["Couldn't send an alert: Notifications are off.\n"]]);

  // Kick-off and a goal.
  vi.setSystemTime(new Date('2026-12-27T16:40:00Z'));
  changeMatch({ started: true, minutes: 9, team_h_score: 1, team_a_score: 0 });
  await start()();
  expect(log).toHaveBeenCalledTimes(3);
});

it('leaves matches that ended long ago alone', async () => {
  config.team = EVERTON;
  data.set('matches', JSON.stringify({ 2645358: { status: 'live' } }));
  expect(await start()()).toBe(HOUR_MS);
  expect(sent).toEqual([]);
  expect(data.get('matches')).toBe('{}');
});

it('logs a check that fails, and tries again', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const check = vi.fn().mockRejectedValueOnce(new Error('No answer.')).mockResolvedValue(HOUR_MS);
  checkForever(check);
  await vi.advanceTimersByTimeAsync(2 * MINUTE_MS);
  expect(log).toHaveBeenCalledWith("Couldn't check for alerts: No answer.\n");
  expect(check).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(HOUR_MS - 1);
  expect(check).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(check).toHaveBeenCalledTimes(3);
});

it('checks straight away when asked, and once more if it was already checking', async () => {
  const check = vi.fn().mockResolvedValue(HOUR_MS);
  const checkNow = checkForever(check);
  await vi.advanceTimersByTimeAsync(5 * MINUTE_MS);
  expect(check).toHaveBeenCalledTimes(1);
  checkNow();
  await vi.advanceTimersByTimeAsync(0);
  expect(check).toHaveBeenCalledTimes(2);

  let finish;
  check.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  checkNow();
  await vi.advanceTimersByTimeAsync(0);
  checkNow();
  await vi.advanceTimersByTimeAsync(MINUTE_MS);
  expect(check).toHaveBeenCalledTimes(3);
  finish(HOUR_MS);
  await vi.advanceTimersByTimeAsync(0);
  expect(check).toHaveBeenCalledTimes(4);
  await vi.advanceTimersByTimeAsync(HOUR_MS - 1);
  expect(check).toHaveBeenCalledTimes(4);
});

it('checks soon after the computer wakes up', async () => {
  const check = vi.fn().mockResolvedValue(HOUR_MS);
  checkForever(check);
  await vi.advanceTimersByTimeAsync(5 * MINUTE_MS);
  vi.setSystemTime(Date.now() + 8 * HOUR_MS);
  await vi.advanceTimersByTimeAsync(MINUTE_MS);
  expect(check).toHaveBeenCalledTimes(2);
});
