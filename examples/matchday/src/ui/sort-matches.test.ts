import { expect, it } from 'vitest';
import type { Fixture } from './matchday-api.ts';
import { findMainMatch, groupByDay, groupByStatus, listScorers } from './sort-matches.ts';

const EVERTON = 11;
const LIVERPOOL = 14;

const createFixture = (changes: Partial<Fixture>): Fixture => ({
  id: 1,
  gameweek: 17,
  kickOff: '2026-12-26T15:00:00Z',
  status: 'scheduled',
  minute: null,
  home: { id: EVERTON, name: 'Everton', shortName: 'EVE', score: null },
  away: { id: LIVERPOOL, name: 'Liverpool', shortName: 'LIV', score: null },
  goals: [],
  ...changes,
});

const finished = createFixture({ id: 1, status: 'finished' });
const live = createFixture({ id: 2, status: 'live' });
const next = createFixture({ id: 3, kickOff: '2026-12-30T15:00:00Z' });
const later = createFixture({ id: 4, gameweek: 18, kickOff: null });

it("shows a team's live match, or else its next, or else its last", () => {
  expect(findMainMatch([finished, live, next, later], EVERTON)).toBe(live);
  expect(findMainMatch([finished, next, later], LIVERPOOL)).toBe(next);
  expect(findMainMatch([createFixture({ status: 'finished' }), finished], EVERTON)).toBe(finished);
  expect(findMainMatch([live], 1)).toBeUndefined();
});

it("groups a gameweek's matches, live ones first", () => {
  expect(groupByStatus([finished, live, next, later], 17)).toEqual([
    { title: 'Live', matches: [live] },
    { title: 'Full time', matches: [finished] },
    { title: 'Still to play', matches: [next] },
  ]);
  expect(groupByStatus([later], 18).map(({ title }) => title)).toEqual(['Still to play']);
});

it('groups the matches to come by day', () => {
  const nameDay = (kickOff: string | null) => kickOff?.slice(0, 10) ?? 'No date';
  expect(groupByDay([finished, live, next, { ...next, id: 5 }, later], nameDay)).toEqual([
    { title: '2026-12-30', matches: [next, { ...next, id: 5 }] },
    { title: 'No date', matches: [later] },
  ]);
});

it('lists scorers, once each', () => {
  const goals = [
    { side: 'home' as const, scorer: 'Barry', isOwnGoal: false },
    { side: 'home' as const, scorer: 'Gruev', isOwnGoal: true },
    { side: 'home' as const, scorer: 'Barry', isOwnGoal: false },
    { side: 'home' as const, scorer: null, isOwnGoal: false },
    { side: 'away' as const, scorer: 'Salah', isOwnGoal: false },
  ];
  const match = createFixture({ goals });
  expect(listScorers(match, 'home')).toBe('Barry (2) · Gruev (own goal)');
  expect(listScorers(match, 'away')).toBe('Salah');
});
