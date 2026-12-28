import type { Fixture, Team } from '../../lib/source.js';

export type { Fixture, Team };

export interface Status {
  readonly source: 'fpl' | 'demo';
  readonly gameweek: number;
}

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

const ask = async (path: string, method = 'GET'): Promise<unknown> => {
  const response = await fetch(`offtab://apps/matchday/api${path}`, { method });
  const answer: unknown = await response.json();
  if (response.ok) return answer;
  const { message } = answer as { message: string };
  throw new ApiError(message, response.status === UNAVAILABLE);
};

export const getStatus = async () => (await ask('/status')) as Status;

export const getTeams = async () => (await ask('/teams')) as readonly Team[];

/** Has the backend look for alerts now, instead of when it next would. */
export const checkNow = () => ask('/check', 'POST');

/** The whole season's, by kick-off. */
export const getFixtures = async () => (await ask('/fixtures')) as readonly Fixture[];
