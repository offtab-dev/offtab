import { expect, it } from 'vitest';
import { findAlert, findSpells, isWet } from './find-rain.js';

const HOUR_MS = 3_600_000;
const WET = { chance: 70, millimetres: 0.4, isSnow: false };
const DRY = { chance: 10, millimetres: 0, isSnow: false };

/** Hours from a picture, such as `..##.`, where `#` is a wet hour. The first starts at `from`. */
const draw = (picture, from = 0) =>
  [...picture].map((hour, index) => ({
    ...(hour === '#' ? WET : DRY),
    startsAt: (from + index) * HOUR_MS,
  }));

const timesIn = (spells) =>
  spells.map(({ startsAt, endsAt }) => [startsAt / HOUR_MS, endsAt / HOUR_MS]);

it.each([
  [{}, true],
  [{ chance: 50, millimetres: 0.1 }, true],
  [{ chance: 49 }, false],
  [{ millimetres: 0 }, false],
  [{ isSnow: true }, false],
])('knows if an hour with %j is wet', (changes, expected) => {
  expect(isWet({ ...WET, ...changes })).toBe(expected);
});

it.each([
  ['.....', []],
  ['..##.', [[2, 4]]],
  ['#.#..', [[0, 3]]],
  [
    '#..##',
    [
      [0, 1],
      [3, 5],
    ],
  ],
])('finds the spells in %s', (picture, expected) => {
  expect(timesIn(findSpells(draw(picture)))).toEqual(expected);
});

it('gives the chance of rain when a spell starts', () => {
  const [first, second] = draw('##');
  expect(findSpells([first, { ...second, chance: 95 }])[0].chance).toBe(70);
});

/**
 * Checks these forecasts in turn, each `[the time, its hours from then]`. Gives the hour that each
 * alert is about, or `null`.
 */
const follow = (checks, hoursBefore = 2) => {
  let told = null;
  return checks.map(([now, picture]) => {
    const spells = findSpells(draw(picture, Math.floor(now)));
    const result = findAlert(spells, told, { now: now * HOUR_MS, hoursBefore });
    told = result.told;
    return result.alert && result.alert.startsAt / HOUR_MS;
  });
};

it('says it once, as early as the user asked', () => {
  const checks = [
    [0, '...##.'],
    [0.9, '...##.'],
    [1, '..##.'],
    [1.5, '..##.'],
    [3, '##.'],
    [4, '#.'],
  ];
  expect(follow(checks)).toEqual([null, null, 3, null, null, null]);
  expect(follow(checks, 3)).toEqual([3, null, null, null, null, null]);
  expect(follow(checks, 1)).toEqual([null, null, null, null, null, null]);
  expect(follow([[2, '.##.']], 1)).toEqual([3]);
});

it('stays quiet when the forecast moves the same rain', () => {
  const later = [
    [1, '..##...'],
    [1.5, '....##.'],
    [3, '...##.'],
  ];
  expect(follow(later)).toEqual([3, null, null]);
  const earlier = [
    [1, '..##...'],
    [1.5, '.##....'],
  ];
  expect(follow(earlier)).toEqual([3, null]);
});

it('stays quiet when the rain goes from the forecast and comes back', () => {
  const checks = [
    [1, '..##.'],
    [1.5, '.....'],
    [2, '.##.'],
  ];
  expect(follow(checks)).toEqual([3, null, null]);
});

it('says it again for the next spell, but not after one dry hour', () => {
  const nextSpell = [
    [1, '..#....#'],
    [3, '#....#'],
    [6, '..#'],
  ];
  expect(follow(nextSpell)).toEqual([3, null, 8]);
  const shower = [
    [1, '..##.#..'],
    [4, '#.#..'],
    [5, '.#..'],
  ];
  expect(follow(shower)).toEqual([3, null, null]);
});

it('says nothing about rain that has started', () => {
  expect(follow([[0.5, '###']])).toEqual([null]);
  const withBreak = [
    [0.5, '##.##'],
    [2, '.##'],
  ];
  expect(follow(withBreak)).toEqual([null, null]);
});
