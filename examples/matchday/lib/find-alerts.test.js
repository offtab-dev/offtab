import { expect, it } from 'vitest';
import { findAlerts } from './find-alerts.js';

const KICK_OFF = Date.parse('2026-12-27T15:00:00Z');
const MINUTE_MS = 60_000;
const SETTINGS = {
  startingSoon: true,
  minutesBefore: 30,
  kickOff: true,
  goals: true,
  fullTime: true,
};

const createFixture = ({ status = 'live', minute = null, score = [null, null], goals = [] }) => ({
  id: 1,
  kickOff: new Date(KICK_OFF).toISOString(),
  status,
  minute,
  home: { id: 11, name: 'Everton', score: score[0] },
  away: { id: 14, name: 'Liverpool', score: score[1] },
  goals,
});

const goal = (side, scorer, isOwnGoal = false) => ({ side, scorer, isOwnGoal });

const SCHEDULED = { status: 'scheduled' };

/** Checks each of these in turn, and gives what was said each time. */
const follow = (steps, { settings = SETTINGS, now = KICK_OFF - 40 * MINUTE_MS } = {}) => {
  let saved;
  return steps.map((step) => {
    const { seen, alerts } = findAlerts(createFixture(step), saved, settings, step.now ?? now);
    // As it is once saved and read again.
    saved = JSON.parse(JSON.stringify(seen));
    return alerts.map(({ title, body }) => `${title}: ${body}`);
  });
};

it('says once that a match starts soon, from the chosen time', () => {
  const at = (minutes) => ({ ...SCHEDULED, now: KICK_OFF - minutes * MINUTE_MS });
  const soon = (time) => [`Starting soon: Everton v Liverpool kicks off in ${time}.`];
  expect(follow([at(31), at(30), at(28), at(0)])).toEqual([[], soon('30 minutes'), [], []]);
  expect(follow([at(1)])).toEqual([soon('1 minute')]);
  expect(follow([at(31)], { settings: { ...SETTINGS, minutesBefore: 60 } })).toEqual([
    soon('31 minutes'),
  ]);
});

it('says each thing once, with the scorers', () => {
  const first = [goal('home', 'Beto')];
  const both = [...first, goal('away', 'Keane', true)];
  const steps = [
    SCHEDULED,
    { minute: 1, score: [0, 0] },
    { minute: 11, score: [1, 0], goals: first },
    { minute: 13, score: [1, 0], goals: first },
    { minute: 60, score: [1, 1], goals: both },
    { status: 'finished', minute: 90, score: [1, 1], goals: both },
    { status: 'finished', minute: 90, score: [1, 1], goals: both },
  ];
  expect(follow(steps)).toEqual([
    [],
    ['Kick-off: Everton v Liverpool'],
    ['Goal for Everton: Everton 1-0 Liverpool. Scored by Beto.'],
    [],
    ['Goal for Liverpool: Everton 1-1 Liverpool. Own goal by Keane.'],
    ['Full time: Everton 1-1 Liverpool'],
    [],
  ]);
});

it('follows a match from when it is first seen', () => {
  const steps = [
    { minute: 40, score: [1, 0] },
    { minute: 50, score: [1, 1] },
  ];
  expect(follow(steps)).toEqual([[], ['Goal for Liverpool: Everton 1-1 Liverpool']]);
  expect(follow([{ status: 'finished', minute: 90, score: [1, 0] }])).toEqual([[]]);
});

it('catches up on goals it missed, but not on a kick-off that was long ago', () => {
  const goals = [goal('home', 'Beto'), goal('home', 'Barry'), goal('away', 'Salah')];
  const [, missed] = follow([SCHEDULED, { minute: 70, score: [2, 1], goals }]);
  expect(missed).toEqual([
    'Goal for Everton: Everton 2-1 Liverpool',
    'Goal for Everton: Everton 2-1 Liverpool',
    'Goal for Liverpool: Everton 2-1 Liverpool. Scored by Salah.',
  ]);
});

it("leaves out a scorer it isn't sure about", () => {
  const steps = [
    { minute: 5, score: [0, 0] },
    { minute: 11, score: [1, 0] },
    { minute: 20, score: [2, 0], goals: [goal('home', 'Beto')] },
    {
      minute: 30,
      score: [3, 0],
      goals: ['Beto', 'Barry', 'Beto'].map((name) => goal('home', name)),
    },
    {
      minute: 40,
      score: [4, 0],
      goals: ['Beto', 'Barry', 'Beto', null].map((name) => goal('home', name)),
    },
  ];
  expect(follow(steps).flat()).toEqual([
    'Goal for Everton: Everton 1-0 Liverpool',
    'Goal for Everton: Everton 2-0 Liverpool',
    'Goal for Everton: Everton 3-0 Liverpool',
    'Goal for Everton: Everton 4-0 Liverpool',
  ]);
});

it('ignores answers that are older than the last one', () => {
  const scored = { minute: 90, score: [1, 0] };
  const steps = [
    { minute: 88, score: [0, 0] },
    scored,
    { minute: 89, score: [0, 0] },
    SCHEDULED,
    // Stoppage time stays at 90, so the minute doesn't say which is newer.
    { minute: 90, score: [0, 0] },
    scored,
  ];
  expect(follow(steps).flat()).toEqual(['Goal for Everton: Everton 1-0 Liverpool']);
});

it('says so if the same side scores after a goal is taken away', () => {
  const steps = [
    [0, 0],
    [1, 0],
    [0, 0],
    [1, 0],
  ].map((score, index) => ({ minute: 20 + index, score }));
  expect(follow(steps).flat()).toHaveLength(2);
});

it('only says what is turned on, and nothing old once it is turned back on', () => {
  const settings = { ...SETTINGS, kickOff: false, goals: false };
  const steps = [
    { ...SCHEDULED, now: KICK_OFF - MINUTE_MS },
    { minute: 1, score: [0, 0] },
    { minute: 9, score: [1, 0] },
    { status: 'finished', minute: 90, score: [1, 0] },
  ];
  expect(follow(steps, { settings }).map((alerts) => alerts.length)).toEqual([1, 0, 0, 1]);

  const goalAt9 = createFixture({ minute: 9, score: [1, 0] });
  const { seen } = findAlerts(goalAt9, undefined, settings, KICK_OFF);
  expect(findAlerts(goalAt9, seen, SETTINGS, KICK_OFF).alerts).toEqual([]);
});
