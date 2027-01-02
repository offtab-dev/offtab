import { findWord } from '../shared/find-word.ts';
import type { Sport } from '../shared/sports.ts';
import type { Story } from './espn.ts';

const DAY_MS = 86_400_000;
const DAYS_KEPT = 30;

/** A story to show. */
export interface Match extends Story {
  /** The user's word that it has, or `null` if the user hasn't added any. */
  readonly word: string | null;
}

/** What's saved between checks. */
export interface Saved {
  /** What the last check looked for, and where. */
  readonly words: readonly string[];
  readonly sports: readonly Sport[];
  /** The `id` of each story, and when it was last in a feed. */
  readonly seen: readonly (readonly [string, number])[];
}

export const NOTHING_SAVED: Saved = { words: [], sports: [], seen: [] };

/** Every story matches if there are no words. */
const matchStory = (story: Story, words: readonly string[]): Match[] => {
  if (words.length === 0) return [{ ...story, word: null }];
  const word = findWord([story.title, story.summary], words);
  return word === undefined ? [] : [{ ...story, word }];
};

/** Newest first. A story can be in two feeds. */
export const findMatches = (stories: readonly Story[], words: readonly string[]): Match[] => {
  const unique = new Map(stories.map((story) => [story.id, story]));
  return [...unique.values()]
    .flatMap((story) => matchStory(story, words))
    .toSorted((first, second) => second.publishedAt - first.publishedAt);
};

/**
 * The stories to tell the user about: ones that weren't there at the last check. What's already
 * there when the user changes the words or adds a sport isn't news, so it also has to match what the
 * last check looked for.
 */
export const findNews = (
  stories: readonly Story[],
  words: readonly string[],
  saved: Saved,
): Match[] => {
  const seen = new Set(saved.seen.map(([id]) => id));
  const fresh = stories.filter(({ id, sport }) => !seen.has(id) && saved.sports.includes(sport));
  return findMatches(fresh, words).filter((story) => matchStory(story, saved.words).length > 0);
};

/** Adds these stories, and forgets ones that left the feeds long ago. */
export const addSeen = (
  seen: Saved['seen'],
  stories: readonly Story[],
  now: number,
): Saved['seen'] => {
  const recent = seen.filter(([, time]) => now - time < DAYS_KEPT * DAY_MS);
  const latest = stories.map(({ id }) => [id, now] as const);
  return [...new Map([...recent, ...latest])];
};
