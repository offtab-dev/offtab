import { SPORTS } from '../shared/sports.ts';
import type { FeedState } from './sports-news-api.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const AGES = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

/** Such as `4 minutes ago`, `2 hours ago` or `yesterday`. */
export const formatAge = (time: number, now: number): string => {
  // The computer's clock can be a little behind ESPN's.
  const age = Math.max(0, now - time);
  if (age < HOUR_MS) return AGES.format(-Math.floor(age / MINUTE_MS), 'minute');
  if (age < DAY_MS) return AGES.format(-Math.floor(age / HOUR_MS), 'hour');
  return AGES.format(-Math.floor(age / DAY_MS), 'day');
};

const describeAge = ({ fetchedAt }: FeedState, now: number): string =>
  fetchedAt === null ? '' : ` Its stories are from ${formatAge(fetchedAt, now)}.`;

const describeProblem = (feed: FeedState, now: number): string => {
  const name = SPORTS.find(({ id }) => id === feed.sport)?.name ?? '';
  return `Couldn't get ${name} news.${describeAge(feed, now)}`;
};

/** One line for each feed that failed, or one for all of them if nothing works. */
export const describeProblems = (feeds: readonly FeedState[], now: number): string[] => {
  const failed = feeds.filter(({ problem }) => problem !== null);
  const [first] = failed;
  const isAll = failed.length === feeds.length;
  if (first?.problem && isAll) return [first.problem + describeAge(first, now)];
  return failed.map((feed) => describeProblem(feed, now));
};

/** When the oldest of the stories came, or `undefined` if a feed failed or hasn't answered. */
export const findCheckedAt = (feeds: readonly FeedState[]): number | undefined => {
  const times = feeds.map(({ fetchedAt, problem }) => (problem === null ? fetchedAt : null));
  const known = times.filter((time) => time !== null);
  return known.length < feeds.length ? undefined : Math.min(...known);
};
