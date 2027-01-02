import { afterEach, expect, it, vi } from 'vitest';
import { getForecast } from './forecast.js';

const LIVERPOOL = { name: 'Liverpool', latitude: 53.41, longitude: -2.98 };
const at = (time) => Date.parse(`2027-01-02T${time}:00Z`);

const createAnswer = () => ({
  timezone: 'Europe/London',
  hourly: {
    time: [at('15:00') / 1000, at('16:00') / 1000, at('17:00') / 1000],
    precipitation: [0, 0.4, 1.2],
    precipitation_probability: [20, 70, 85],
    weather_code: [3, 61, 73],
  },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const answerWith = (body, init) => {
  const fetch = vi.fn(async () => Response.json(body, init));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

it('gives each hour from when it starts, and knows snow from rain', async () => {
  const fetch = answerWith(createAnswer());
  expect(await getForecast(LIVERPOOL)).toEqual({
    timeZone: 'Europe/London',
    hours: [
      { startsAt: at('14:00'), chance: 20, millimetres: 0, isSnow: false },
      { startsAt: at('15:00'), chance: 70, millimetres: 0.4, isSnow: false },
      { startsAt: at('16:00'), chance: 85, millimetres: 1.2, isSnow: true },
    ],
  });
  const url = new URL(fetch.mock.calls[0][0]);
  expect(url.host).toBe('api.open-meteo.com');
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    latitude: '53.41',
    longitude: '-2.98',
    timeformat: 'unixtime',
    timezone: 'auto',
  });
});

it('counts a missing figure as no rain', async () => {
  const answer = createAnswer();
  answer.hourly.precipitation[1] = null;
  answer.hourly.precipitation_probability = [null, 70];
  answerWith(answer);
  const { hours } = await getForecast(LIVERPOOL);
  expect(hours.map(({ chance, millimetres }) => [chance, millimetres])).toEqual([
    [0, 0],
    [70, 0],
    [0, 1.2],
  ]);
});

it('gives a clear message when it cannot reach Open-Meteo, or is refused', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));
  await expect(getForecast(LIVERPOOL)).rejects.toThrow("Couldn't reach Open-Meteo.");
  answerWith({ error: true }, { status: 429 });
  await expect(getForecast(LIVERPOOL)).rejects.toThrow('Open-Meteo answered with an error (429).');
});

const withHourly = (changes) => {
  const answer = createAnswer();
  return { ...answer, hourly: { ...answer.hourly, ...changes } };
};

it.each([
  ['nothing', null],
  ['no hours', { timezone: 'Europe/London' }],
  ['an empty list', withHourly({ time: [] })],
  ['no chance of rain', withHourly({ precipitation_probability: undefined })],
  ['times that are not numbers', withHourly({ time: ['2027-01-02T15:00', 1, 2] })],
  ['no time zone', { ...createAnswer(), timezone: undefined }],
])('gives a clear message for an answer with %s', async (_name, answer) => {
  answerWith(answer);
  await expect(getForecast(LIVERPOOL)).rejects.toThrow("Umbrella can't read Open-Meteo's answer.");
});
