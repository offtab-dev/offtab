import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Settings } from '../shared/settings.ts';
import { checkForever } from './check-forever.ts';
import { createNewsCheck } from './news-check.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const NOW = Date.parse('2027-01-02T12:00:00Z');

let settings: Settings;
let data: Map<string, string>;
/** The titles in each feed now, by the sport's part of its address. */
let titles: Record<string, string[]>;

const createItem = (title: string, index: number): string =>
  `<item><title>${title}</title><link>https://www.espn.com/${String(index)}</link>` +
  `<pubDate>Sat, 2 Jan 2027 0${String(index)}:00:00 GMT</pubDate><guid>${title}</guid></item>`;

const answer = (url: string): Promise<Response> => {
  const path = url.split('/').at(-2) ?? '';
  const items = (titles[path] ?? []).map(createItem).join('');
  return Promise.resolve(new Response(`<rss><channel>${items}</channel></rss>`));
};

const fetch = vi.fn(answer);
const notify = vi.fn<(alert: object) => Promise<void>>();

/** A new one has forgotten everything that isn't saved, as after a restart. */
const createCheck = () =>
  createNewsCheck({
    getAppConfig: () => Promise.resolve({ ...settings }),
    getData: (key) => Promise.resolve(JSON.parse(data.get(key) ?? 'null')),
    setData: (key, value) => {
      data.set(key, JSON.stringify(value));
      return Promise.resolve();
    },
    notify,
  });

const wait = (time: number): void => {
  vi.setSystemTime(Date.now() + time);
};

const alertTitles = (): unknown[] =>
  notify.mock.calls.map(([alert]) => 'title' in alert && alert.title);

beforeEach(() => {
  settings = { words: ['Madrid'], sports: ['football'], hasAlerts: true };
  data = new Map();
  titles = { soccer: ['Madrid win', 'Arsenal draw'], nfl: [] };
  fetch.mockReset().mockImplementation(answer);
  notify.mockReset().mockResolvedValue();
  vi.stubGlobal('fetch', fetch);
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('shows the stories there are, without an alert', async () => {
  const { check, getResults } = createCheck();
  expect(await check()).toBe(HOUR_MS);
  expect(getResults()).toMatchObject({
    words: ['Madrid'],
    feeds: [{ sport: 'football', fetchedAt: NOW, problem: null }],
    stories: [{ title: 'Madrid win', word: 'Madrid', sport: 'football' }],
  });
  expect(notify).not.toHaveBeenCalled();
});

it('tells the user about each new story once, even across restarts', async () => {
  await createCheck().check();
  titles.soccer?.push('Madrid sign a keeper');
  for (let count = 0; count < 3; count += 1) {
    wait(HOUR_MS);
    await createCheck().check();
  }
  expect(notify.mock.calls).toEqual([
    [{ title: 'Madrid sign a keeper', body: 'Football · ESPN', link: 'https://www.espn.com/2' }],
  ]);
});

it('sends one alert for many stories, and three by themselves with the newest last', async () => {
  const { check } = createCheck();
  settings = { ...settings, sports: ['football', 'nfl'] };
  await check();
  titles.soccer?.push('Madrid 1', 'Madrid 2', 'Madrid 3');
  wait(HOUR_MS);
  await check();
  expect(alertTitles()).toEqual(['Madrid 1', 'Madrid 2', 'Madrid 3']);

  notify.mockClear();
  titles.soccer?.push('Madrid 4', 'Madrid 5', 'Madrid 6');
  titles.nfl?.push('Madrid hosts a game');
  wait(HOUR_MS);
  await check();
  expect(notify.mock.calls).toEqual([
    [{ title: '4 new stories', body: 'Football, NFL · ESPN', route: '/' }],
  ]);
});

it('shows and tells the user about every story without any words', async () => {
  settings = { ...settings, words: [] };
  const { check, getResults } = createCheck();
  await check();
  expect(getResults().stories.map(({ word }) => word)).toEqual([null, null]);
  titles.soccer?.push('Chelsea win');
  wait(HOUR_MS);
  await check();
  expect(alertTitles()).toEqual(['Chelsea win']);
});

it('asks for nothing without a sport', async () => {
  const { check, getResults } = createCheck();
  settings = { ...settings, sports: [] };
  expect(await check()).toBe(HOUR_MS);
  expect(fetch).not.toHaveBeenCalled();
  expect(getResults()).toEqual({ words: ['Madrid'], feeds: [], stories: [] });
});

it('finds a new word straight away, without asking ESPN again or sending an alert', async () => {
  const { check, getResults } = createCheck();
  await check();
  wait(10 * MINUTE_MS);
  settings = { ...settings, words: ['Madrid', 'Arsenal'] };
  expect(await check()).toBe(50 * MINUTE_MS);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(getResults().stories.map(({ title }) => title)).toEqual(['Arsenal draw', 'Madrid win']);
  expect(notify).not.toHaveBeenCalled();
});

it('sends no alert for a word or sport the user has just added', async () => {
  const { check } = createCheck();
  await check();
  wait(HOUR_MS);
  titles.soccer?.push('Chelsea win');
  titles.nfl?.push('Madrid hosts a game');
  settings = { words: ['Madrid', 'Chelsea'], sports: ['football', 'nfl'], hasAlerts: true };
  await check();
  expect(notify).not.toHaveBeenCalled();

  wait(HOUR_MS);
  titles.soccer?.push('Chelsea lose');
  await check();
  expect(alertTitles()).toEqual(['Chelsea lose']);
});

it('says nothing about what came while a sport or alerts were off', async () => {
  const { check } = createCheck();
  await check();
  settings = { ...settings, sports: [] };
  await check();
  titles.soccer?.push('Madrid 1');
  settings = { ...settings, sports: ['football'], hasAlerts: false };
  await check();
  titles.soccer?.push('Madrid 2');
  wait(HOUR_MS);
  await check();
  settings = { ...settings, hasAlerts: true };
  await check();
  expect(notify).not.toHaveBeenCalled();
});

it('keeps the other feeds when one fails, and only asks for that one again', async () => {
  const { check, getResults } = createCheck();
  settings = { ...settings, sports: ['football', 'nfl'] };
  await check();
  titles.soccer?.push('Madrid sign a keeper');
  wait(HOUR_MS);
  const failWhen = (path: string) => (url: string) =>
    url.includes(path) ? Promise.reject(new TypeError('fetch failed')) : answer(url);
  fetch.mockImplementation(failWhen('nfl'));
  await expect(check()).rejects.toThrow("Couldn't reach ESPN.");
  expect(alertTitles()).toEqual(['Madrid sign a keeper']);
  expect(getResults().feeds).toEqual([
    { sport: 'football', fetchedAt: NOW + HOUR_MS, problem: null },
    { sport: 'nfl', fetchedAt: NOW, problem: "Couldn't reach ESPN." },
  ]);

  fetch.mockClear().mockImplementation(answer);
  wait(10 * MINUTE_MS);
  expect(await check()).toBe(50 * MINUTE_MS);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('keeps the stories without the internet, and sends no alerts for a feed it never had', async () => {
  const { check, getResults } = createCheck();
  fetch.mockRejectedValue(new TypeError('fetch failed'));
  await expect(check()).rejects.toThrow("Couldn't reach ESPN.");
  fetch.mockImplementation(answer);
  await check();
  expect(notify).not.toHaveBeenCalled();

  fetch.mockRejectedValue(new TypeError('fetch failed'));
  wait(HOUR_MS);
  await expect(check()).rejects.toThrow();
  expect(getResults().stories).toHaveLength(1);
});

it('logs an alert that is refused, without failing', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const { check } = createCheck();
  await check();
  titles.soccer?.push('Madrid sign a keeper');
  wait(HOUR_MS);
  notify.mockRejectedValue(new Error('Notifications are off.'));
  await check();
  expect(log.mock.calls).toEqual([["Couldn't send an alert: Notifications are off.\n"]]);
});

it('checks every hour, and sooner after a failure', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  checkForever(createCheck().check);
  await vi.advanceTimersByTimeAsync(0);
  fetch.mockResolvedValueOnce(new Response('', { status: 502 }));
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(log.mock.calls).toEqual([
    ["Couldn't check the news: ESPN answered with an error (502).\n"],
  ]);
  await vi.advanceTimersByTimeAsync(10 * MINUTE_MS);
  expect(fetch).toHaveBeenCalledTimes(3);
});
