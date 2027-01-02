import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkForever } from './check-forever.js';
import { createRainCheck } from './rain-check.js';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const HOURS = 24;
const MIDNIGHT = Date.parse('2027-01-02T00:00:00Z');
const LIVERPOOL = {
  name: 'Liverpool',
  area: 'England, United Kingdom',
  latitude: 53.41,
  longitude: -2.98,
};
const KOLKATA = { name: 'Kolkata', area: 'India', latitude: 22.57, longitude: 88.36 };

let config;
let data;
let wetHours;
let timezone;
let fetch;
let offtab;

/** What Open-Meteo answers now. Each of its figures is for the hour before. */
const createAnswer = () => {
  const firstHour = Math.floor((Date.now() - MIDNIGHT) / HOUR_MS) - 1;
  const hours = Array.from({ length: HOURS }, (_, index) => firstHour + index);
  const isWet = (hour) => wetHours.includes(hour);
  return {
    timezone,
    hourly: {
      time: hours.map((hour) => (MIDNIGHT + (hour + 1) * HOUR_MS) / 1000),
      precipitation: hours.map((hour) => (isWet(hour) ? 0.4 : 0)),
      precipitation_probability: hours.map((hour) => (isWet(hour) ? 70 : 5)),
      weather_code: hours.map((hour) => (isWet(hour) ? 61 : 3)),
    },
  };
};

const goTo = (time) => vi.setSystemTime(new Date(`2027-01-02T${time}:00Z`));
const at = (time) => Date.parse(`2027-01-02T${time}:00Z`);

beforeEach(() => {
  config = { place: LIVERPOOL, hasAlerts: true, hoursBefore: 2 };
  data = new Map();
  wetHours = [15, 16, 17, 18];
  timezone = 'Europe/London';
  fetch = vi.fn(async () => Response.json(createAnswer()));
  vi.stubGlobal('fetch', fetch);
  vi.useFakeTimers({ now: at('11:10') });
  offtab = {
    getAppConfig: async () => config,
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

it('gives the next 12 hours, and when it will rain', async () => {
  const { check, getResults } = createRainCheck(offtab);
  expect(await check()).toBe(30 * MINUTE_MS);
  const { hours, ...results } = getResults();
  expect(results).toEqual({
    place: { name: 'Liverpool', area: 'England, United Kingdom' },
    timeZone: 'Europe/London',
    rain: { startsAt: at('15:00'), endsAt: at('19:00'), chance: 70 },
    checkedAt: at('11:10'),
    problem: null,
  });
  expect(hours).toHaveLength(12);
  expect(hours[0].startsAt).toBe(at('11:00'));
  expect(offtab.setBadge).toHaveBeenLastCalledWith('15:00');
});

it('says once when it will rain soon, even across restarts', async () => {
  await createRainCheck(offtab).check();
  expect(offtab.notify).not.toHaveBeenCalled();
  for (const time of ['13:10', '13:40', '14:10']) {
    goTo(time);
    // A new one has forgotten everything that isn't saved, as after a restart.
    await createRainCheck(offtab).check();
  }
  expect(offtab.notify.mock.calls).toEqual([
    [{ title: 'Rain from about 15:00', body: '70% chance in Liverpool.' }],
  ]);
});

it("uses the town's own time zone", async () => {
  config.place = KOLKATA;
  timezone = 'Asia/Kolkata';
  wetHours = [12];
  await createRainCheck(offtab).check();
  expect(offtab.setBadge).toHaveBeenLastCalledWith('17:30');
  expect(offtab.notify.mock.calls[0][0].title).toBe('Rain from about 17:30');
});

it('asks nothing without a town', async () => {
  const { check, getResults } = createRainCheck(offtab);
  config.place = undefined;
  await check();
  expect(fetch).not.toHaveBeenCalled();
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
  const nothing = { place: null, timeZone: null, hours: [], rain: null };
  expect(getResults()).toEqual({ ...nothing, checkedAt: null, problem: null });
});

it('changes the badge when the rain starts and stops', async () => {
  const { check } = createRainCheck(offtab);
  goTo('14:50');
  expect(await check()).toBe(10 * MINUTE_MS);
  goTo('15:00');
  await check();
  expect(offtab.setBadge).toHaveBeenLastCalledWith('Rain');
  goTo('18:45');
  expect(await check()).toBe(15 * MINUTE_MS);
  goTo('19:00');
  await check();
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
});

it('leaves out rain after the next 12 hours, and an end it cannot know', async () => {
  const { check, getResults } = createRainCheck(offtab);
  wetHours = [23];
  await check();
  expect(getResults().rain).toBeNull();
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
  wetHours = Array.from({ length: HOURS }, (_, index) => 20 + index);
  await check();
  expect(getResults().rain).toEqual({ startsAt: at('20:00'), endsAt: null, chance: 70 });
});

it('sends nothing while alerts are off, and catches up once they are on', async () => {
  const { check } = createRainCheck(offtab);
  goTo('13:30');
  config.hasAlerts = false;
  await check();
  expect(offtab.notify).not.toHaveBeenCalled();
  expect(offtab.setBadge).toHaveBeenLastCalledWith('15:00');
  config.hasAlerts = true;
  await check();
  expect(offtab.notify).toHaveBeenCalledTimes(1);
});

it('keeps the last forecast without the internet, and still says when it will rain', async () => {
  const { check, getResults } = createRainCheck(offtab);
  await check();
  fetch.mockRejectedValue(new TypeError('fetch failed'));
  goTo('13:30');
  const problem = "Couldn't reach Open-Meteo.";
  await expect(check()).rejects.toThrow(problem);
  expect(getResults()).toMatchObject({ checkedAt: at('11:10'), problem });
  expect(getResults().hours[0].startsAt).toBe(at('13:00'));
  expect(offtab.notify).toHaveBeenCalledTimes(1);

  // By then, the forecast has run out.
  vi.setSystemTime(at('11:10') + HOURS * HOUR_MS);
  await expect(check()).rejects.toThrow(problem);
  expect(getResults()).toMatchObject({ hours: [], rain: null });
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
});

it('forgets the old town when it changes, even if the check fails', async () => {
  const { check, getResults } = createRainCheck(offtab);
  goTo('13:30');
  await check();
  config.place = KOLKATA;
  fetch.mockRejectedValueOnce(new TypeError('fetch failed'));
  await expect(check()).rejects.toThrow();
  expect(getResults()).toMatchObject({ place: { name: 'Kolkata' }, hours: [], checkedAt: null });

  // The same time in another town is another spell.
  await check();
  expect(offtab.notify.mock.calls.map(([{ body }]) => body)).toEqual([
    '70% chance in Liverpool.',
    '70% chance in Kolkata.',
  ]);
});

it('forgets the forecast when the town is cleared', async () => {
  const { check, getResults } = createRainCheck(offtab);
  await check();
  config.place = undefined;
  await check();
  expect(getResults()).toMatchObject({ place: null, hours: [], rain: null });
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
});

it('logs an alert that is refused, without showing a problem', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  offtab.notify.mockRejectedValue(new Error('Notifications are off.'));
  const { check, getResults } = createRainCheck(offtab);
  goTo('13:30');
  await check();
  expect(log.mock.calls).toEqual([["Couldn't send an alert: Notifications are off.\n"]]);
  expect(getResults().problem).toBeNull();
});

it('checks every half hour, and sooner after a failure', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  checkForever(createRainCheck(offtab).check);
  await vi.advanceTimersByTimeAsync(0);
  fetch.mockResolvedValueOnce(new Response('', { status: 502 }));
  await vi.advanceTimersByTimeAsync(30 * MINUTE_MS);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(log.mock.calls).toEqual([
    ["Couldn't check the forecast: Open-Meteo answered with an error (502).\n"],
  ]);
  await vi.advanceTimersByTimeAsync(5 * MINUTE_MS);
  expect(fetch).toHaveBeenCalledTimes(3);
});
