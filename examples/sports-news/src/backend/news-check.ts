import type * as Offtab from 'offtab';
import type { Settings } from '../shared/settings.ts';
import { labelOf } from '../shared/sports.ts';
import type { Sport } from '../shared/sports.ts';
import { getStories } from './espn.ts';
import type { Story } from './espn.ts';
import { addSeen, findMatches, findNews, NOTHING_SAVED } from './find-news.ts';
import type { Match, Saved } from './find-news.ts';

const CHECK_MS = 3_600_000;
/** ESPN asks for 30 minutes between requests, so a changed setting uses the stories it has. */
const FRESH_MS = 1_800_000;
/** More than this at once come as one alert. */
const MAX_ALERTS = 3;
const SAVED_KEY = 'saved';

type OfftabClient = Pick<typeof Offtab, 'getAppConfig' | 'getData' | 'setData' | 'notify'>;

interface Feed {
  readonly stories: readonly Story[];
  /** When ESPN last answered. */
  readonly fetchedAt: number | null;
  /** Why the last request failed. The stories are from the one before. */
  readonly problem: string | null;
}

const EMPTY_FEED: Feed = { stories: [], fetchedAt: null, problem: null };

/** What the page needs to know about one feed. */
export interface FeedState {
  readonly sport: Sport;
  /** `null` until ESPN has answered. */
  readonly fetchedAt: number | null;
  readonly problem: string | null;
}

export interface Results {
  readonly words: readonly string[];
  /** The ones the user turned on. */
  readonly feeds: readonly FeedState[];
  readonly stories: readonly Match[];
}

const isFresh = ({ fetchedAt, problem }: Feed, now: number): boolean =>
  problem === null && fetchedAt !== null && now - fetchedAt < FRESH_MS;

const refresh = async (sport: Sport, feed: Feed): Promise<Feed> => {
  if (isFresh(feed, Date.now())) return feed;
  try {
    return { stories: await getStories(sport), fetchedAt: Date.now(), problem: null };
  } catch (error) {
    return { ...feed, problem: error instanceof Error ? error.message : String(error) };
  }
};

const describeMany = (news: readonly Match[]): Offtab.NotifyOptions => {
  const sports = [...new Set(news.map(({ sport }) => labelOf(sport)))];
  const title = `${String(news.length)} new stories`;
  return { title, body: `${sports.join(', ')} · ESPN`, route: '/' };
};

/** Oldest first, so the newest is on top. */
const createAlerts = (news: readonly Match[]): Offtab.NotifyOptions[] => {
  if (news.length > MAX_ALERTS) return [describeMany(news)];
  return news
    .map(({ title, sport, link }) => ({ title, body: `${labelOf(sport)} · ESPN`, link }))
    .toReversed();
};

/** A failure only goes in the log, such as when the user has turned off notifications. */
const sendAlerts = async (offtab: OfftabClient, news: readonly Match[]): Promise<void> => {
  try {
    for (const alert of createAlerts(news)) await offtab.notify(alert);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Couldn't send an alert: ${reason}\n`);
  }
};

/**
 * `check` gets the news, says what's new, and gives the milliseconds to wait before the next one.
 * Without a sport it asks for nothing. `getResults` gives what the last check found.
 */
export const createNewsCheck = (offtab: OfftabClient) => {
  let words: readonly string[] = [];
  let feeds = new Map<Sport, Feed>();

  const listStories = (): Story[] => [...feeds.values()].flatMap(({ stories }) => stories);

  const tellUser = async (hasAlerts: boolean): Promise<void> => {
    const saved = ((await offtab.getData(SAVED_KEY)) as Saved | null) ?? NOTHING_SAVED;
    const stories = listStories();
    const news = findNews(stories, words, saved);
    // A feed that has never answered is still new at the next check.
    const sports = [...feeds.keys()].filter(
      (sport) => saved.sports.includes(sport) || feeds.get(sport)?.fetchedAt,
    );
    // Saved before sending, so that nothing is sent twice if this stops halfway.
    const seen = addSeen(saved.seen, stories, Date.now());
    await offtab.setData(SAVED_KEY, { words, sports, seen });
    if (hasAlerts) await sendAlerts(offtab, news);
  };

  const check = async (): Promise<number> => {
    const settings = (await offtab.getAppConfig()) as unknown as Settings;
    ({ words } = settings);
    feeds = new Map(settings.sports.map((sport) => [sport, feeds.get(sport) ?? EMPTY_FEED]));
    await Promise.all(
      [...feeds].map(async ([sport, feed]) => feeds.set(sport, await refresh(sport, feed))),
    );
    await tellUser(settings.hasAlerts);

    const states = [...feeds.values()];
    const problem = states.find((feed) => feed.problem !== null)?.problem;
    if (problem) throw new Error(problem);
    const oldest = Math.min(Date.now(), ...states.map(({ fetchedAt }) => fetchedAt ?? 0));
    return oldest + CHECK_MS - Date.now();
  };

  const getResults = (): Results => ({
    words,
    feeds: [...feeds].map(([sport, { fetchedAt, problem }]) => ({ sport, fetchedAt, problem })),
    stories: findMatches(listStories(), words),
  });

  return { check, getResults };
};
