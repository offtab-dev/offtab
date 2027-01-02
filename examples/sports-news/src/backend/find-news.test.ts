import { expect, it } from 'vitest';
import type { Story } from './espn.ts';
import { addSeen, findMatches, findNews } from './find-news.ts';
import type { Saved } from './find-news.ts';

const DAY_MS = 86_400_000;

const createStory = (id: string, changes: Partial<Story> = {}): Story => ({
  id,
  sport: 'football',
  title: 'Real Madrid win',
  summary: '',
  link: `https://www.espn.com/${id}`,
  publishedAt: 0,
  ...changes,
});

const WORDS = ['Real Madrid'];
const SAVED: Saved = { words: WORDS, sports: ['football'], seen: [['old', 0]] };
const idsOf = (stories: readonly Story[]): string[] => stories.map(({ id }) => id);

it('finds words in the title or the summary, newest first', () => {
  const stories = [
    createStory('a', { publishedAt: 1 }),
    createStory('b', { title: 'A late win', summary: 'It was Real Madrid again', publishedAt: 3 }),
    createStory('c', { title: 'Arsenal draw', publishedAt: 2 }),
  ];
  const matches = findMatches(stories, ['Real Madrid', 'win']);
  expect(matches.map(({ id, word }) => [id, word])).toEqual([
    ['b', 'Real Madrid'],
    ['a', 'Real Madrid'],
  ]);
});

it('finds every story when there are no words', () => {
  const stories = [createStory('a'), createStory('b', { title: 'Arsenal draw' })];
  expect(findMatches(stories, []).map(({ word }) => word)).toEqual([null, null]);
  expect(findNews(stories, [], { ...SAVED, words: [] })).toHaveLength(2);
});

it('only counts stories that the last check looked for too', () => {
  const stories = [createStory('a'), createStory('b', { title: 'Arsenal draw' })];
  const newsAfter = (before: string[], now: string[]) =>
    idsOf(findNews(stories, now, { ...SAVED, words: before }));
  expect(newsAfter(WORDS, [])).toEqual(['a']);
  expect(newsAfter([], WORDS)).toEqual(['a']);
  expect(newsAfter(WORDS, ['Arsenal'])).toEqual([]);
});

it('gives a story in two feeds once', () => {
  const stories = [createStory('a'), createStory('a', { sport: 'nfl' })];
  expect(findMatches(stories, ['Real Madrid'])).toHaveLength(1);
  expect(findNews(stories, WORDS, { ...SAVED, sports: ['football', 'nfl'] })).toHaveLength(1);
});

it('only counts stories that were not there before', () => {
  const stories = [createStory('old', { title: 'Real Madrid win 3-0' }), createStory('new')];
  expect(idsOf(findNews(stories, WORDS, SAVED))).toEqual(['new']);
});

it('says nothing at the first check, or about a new sport', () => {
  const stories = [createStory('new'), createStory('other', { sport: 'nba' })];
  expect(findNews(stories, WORDS, { words: [], sports: [], seen: [] })).toEqual([]);
  expect(idsOf(findNews(stories, WORDS, SAVED))).toEqual(['new']);
});

it('forgets a story 30 days after it leaves the feeds', () => {
  const now = 40 * DAY_MS;
  const seen = [
    ['gone', 10 * DAY_MS],
    ['recent', 11 * DAY_MS],
    ['still here', 1],
  ] as const;
  expect(addSeen(seen, [createStory('still here'), createStory('new')], now)).toEqual([
    ['recent', 11 * DAY_MS],
    ['still here', now],
    ['new', now],
  ]);
});
