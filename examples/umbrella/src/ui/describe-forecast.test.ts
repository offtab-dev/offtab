import { expect, it } from 'vitest';
import { describeForecast, formatAge } from './describe-forecast.ts';
import type { Results } from './umbrella-api.ts';

const at = (time: string): number => Date.parse(`2027-01-02T${time}:00Z`);
const NOW = at('11:10');
const LIVERPOOL = { name: 'Liverpool', area: 'England, United Kingdom' };
const HOUR = { startsAt: at('11:00'), chance: 5, millimetres: 0, isSnow: false };
const RESULTS: Results = {
  place: LIVERPOOL,
  timeZone: 'Europe/London',
  hours: Array.from({ length: 12 }, () => HOUR),
  rain: null,
  checkedAt: NOW,
  problem: null,
};

const describeWith = (changes: Partial<Results>, timeZone = 'Europe/London') =>
  describeForecast({ ...RESULTS, ...changes }, LIVERPOOL, timeZone, NOW);

it('says when rain starts and stops, in the time zone of the town', () => {
  const rain = { startsAt: at('15:00'), endsAt: at('19:00'), chance: 70 };
  expect(describeWith({ rain })).toEqual({
    title: 'Rain from about 15:00',
    details: 'Until about 19:00 in Liverpool, England, United Kingdom',
  });
  expect(describeWith({ rain }, 'Asia/Kolkata').title).toBe('Rain from about 20:30');
});

it('says when it is raining, without an end it cannot know', () => {
  expect(describeWith({ rain: { startsAt: at('11:00'), endsAt: null, chance: 70 } })).toEqual({
    title: 'Rain now',
    details: 'Liverpool, England, United Kingdom',
  });
});

it('only speaks for the hours it has', () => {
  expect(describeWith({}).title).toBe('No rain in the next 12 hours');
  expect(describeWith({ hours: [HOUR] }).title).toBe('No rain in the next hour');
});

it('says how long ago it checked', () => {
  expect(formatAge(at('11:06'), NOW)).toBe('4 minutes ago');
  expect(formatAge(at('11:09'), NOW)).toBe('1 minute ago');
  expect(formatAge(NOW, NOW)).toBe('this minute');
});
