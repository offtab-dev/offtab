import type { Fixture, Team } from '../../lib/source.js';

export type { Fixture, Team };

export interface Status {
  readonly source: 'fpl' | 'demo';
  readonly gameweek: number;
}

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

const ask = async (path: string): Promise<unknown> => {
  const response = await fetch(`offtab://apps/matchday/api${path}`);
  const answer: unknown = await response.json();
  if (response.ok) return answer;
  const { message } = answer as { message: string };
  throw new ApiError(message, response.status === UNAVAILABLE);
};

export const getStatus = async () => (await ask('/status')) as Status;

/** The whole season's, by kick-off. */
export const getFixtures = async () => (await ask('/fixtures')) as readonly Fixture[];
