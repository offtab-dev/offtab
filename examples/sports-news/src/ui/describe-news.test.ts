import { expect, it } from 'vitest';
import { describeProblems, findCheckedAt, formatAge } from './describe-news.ts';
import type { FeedState } from './sports-news-api.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const NOW = 100 * HOUR_MS;

const FOOTBALL: FeedState = { sport: 'football', fetchedAt: NOW - 3 * HOUR_MS, problem: null };
const NFL: FeedState = { sport: 'nfl', fetchedAt: NOW, problem: null };
const PROBLEM = "Couldn't reach ESPN.";

it.each([
  [-MINUTE_MS, 'this minute'],
  [4 * MINUTE_MS, '4 minutes ago'],
  [119 * MINUTE_MS, '1 hour ago'],
  [24 * HOUR_MS, 'yesterday'],
  [72 * HOUR_MS, '3 days ago'],
])('says how long ago %i milliseconds is', (age, expected) => {
  expect(formatAge(NOW - age, NOW)).toBe(expected);
});

it('names a feed that failed, or says once that none work', () => {
  expect(describeProblems([FOOTBALL, NFL], NOW)).toEqual([]);
  const failed = { ...FOOTBALL, problem: PROBLEM };
  expect(describeProblems([failed, NFL], NOW)).toEqual([
    "Couldn't get football news. Its stories are from 3 hours ago.",
  ]);
  expect(describeProblems([failed, { ...NFL, problem: PROBLEM }], NOW)).toEqual([
    "Couldn't reach ESPN. Its stories are from 3 hours ago.",
  ]);
  expect(describeProblems([{ ...failed, fetchedAt: null }], NOW)).toEqual([PROBLEM]);
});

it('only says when it checked if every feed answered', () => {
  expect(findCheckedAt([FOOTBALL, NFL])).toBe(FOOTBALL.fetchedAt);
  expect(findCheckedAt([FOOTBALL, { ...NFL, problem: PROBLEM }])).toBeUndefined();
  expect(findCheckedAt([{ ...NFL, fetchedAt: null }])).toBeUndefined();
});
