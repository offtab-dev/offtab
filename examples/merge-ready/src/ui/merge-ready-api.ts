import type { Results } from '../../lib/pull-request-check.js';
import type { PullRequest } from '../../lib/read-pull-request.js';

export type { PullRequest, Results };

/** What Offtab answers while the backend is starting. */
const UNAVAILABLE = 503;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly isStarting: boolean,
  ) {
    super(message);
  }
}

const ask = async (path: string, method: string): Promise<Results> => {
  const response = await fetch(`offtab://apps/merge-ready/api${path}`, { method });
  const answer: unknown = await response.json();
  if (response.ok) return answer as Results;
  const { message } = answer as { message: string };
  throw new ApiError(message, response.status === UNAVAILABLE);
};

/** What the backend found at its last check. */
export const getResults = () => ask('/pull-requests', 'GET');

/** Has the backend ask GitHub now, and gives what it found. */
export const checkNow = () => ask('/check', 'POST');
