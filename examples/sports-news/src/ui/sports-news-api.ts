import type { Match } from '../backend/find-news.ts';
import type { FeedState, Results } from '../backend/news-check.ts';

export type { FeedState, Match, Results };

/** What Offtab answers when the backend isn't running, such as after a crash. */
const UNAVAILABLE = 503;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly isUnavailable: boolean,
  ) {
    super(message);
  }
}

const ask = async (path: string, method: string): Promise<Results> => {
  const response = await fetch(`offtab://apps/sports-news/api${path}`, { method });
  const answer: unknown = await response.json();
  if (response.ok) return answer as Results;
  const { message } = answer as { message: string };
  throw new ApiError(message, response.status === UNAVAILABLE);
};

/** What the backend found at its last check. */
export const getResults = () => ask('/stories', 'GET');

/** Has the backend check for news now, and gives what it found. */
export const checkNow = () => ask('/check', 'POST');
