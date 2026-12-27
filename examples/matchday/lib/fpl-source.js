import { createCache } from './cache.js';
import { readFixtures, readSeason } from './read-fpl.js';

/**
 * Fantasy Premier League's own API. It needs no account, but it isn't official: it can change at any
 * time. If it does, this file and `read-fpl.js` are the ones to fix.
 */
const API = 'https://fantasy.premierleague.com/api';
const HEADERS = { 'User-Agent': 'matchday-example/1.0' };
const TIMEOUT_MS = 15_000;

/** 6 hours. */
const SEASON_AGE_MS = 21_600_000;
/** 10 minutes. */
const FIXTURES_AGE_MS = 600_000;
/** 1 minute. */
const LIVE_FIXTURES_AGE_MS = 60_000;

const request = async (path) => {
  let response;
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    response = await fetch(`${API}${path}`, { headers: HEADERS, signal });
  } catch (error) {
    throw new Error("Couldn't reach Fantasy Premier League.", { cause: error });
  }
  if (!response.ok) {
    throw new Error(`Fantasy Premier League answered with an error (${response.status}).`);
  }
  return response;
};

/** Gets an answer and reads it with `parse`, which throws if it isn't what it should be. */
const load = async (path, parse) => {
  const response = await request(path);
  try {
    return parse(await response.json());
  } catch (error) {
    const message = `Matchday can't read Fantasy Premier League's answer: ${error.message}.`;
    throw new Error(message, { cause: error });
  }
};

const byKickOff = (first, second) =>
  (Date.parse(first.kickOff) || Infinity) - (Date.parse(second.kickOff) || Infinity);

/** @returns {import('./source.js').Source} */
export const createFplSource = ({ now = Date.now } = {}) => {
  const cached = createCache({ now });

  const getSeason = () =>
    cached(
      '/bootstrap-static/',
      () => load('/bootstrap-static/', readSeason),
      () => SEASON_AGE_MS,
    );

  /** Also true once a match should have started, so its kick-off isn't missed. */
  const isMatchOn = ({ status, kickOff }) => {
    if (status === 'live') return true;
    return status === 'scheduled' && Date.parse(kickOff) <= now();
  };

  return {
    speed: 1,

    getTeams: async () => [...(await getSeason()).teams.values()],

    getFixtures: async ({ gameweek } = {}) => {
      const season = await getSeason();
      const path = gameweek === undefined ? '/fixtures/' : `/fixtures/?event=${gameweek}`;
      const parse = (answer) => readFixtures(answer, season).toSorted(byKickOff);
      return cached(
        path,
        () => load(path, parse),
        (fixtures) => (fixtures.some(isMatchOn) ? LIVE_FIXTURES_AGE_MS : FIXTURES_AGE_MS),
      );
    },

    getCurrentGameweek: async () => {
      const { gameweeks } = await getSeason();
      const current = gameweeks.findLast(({ startsAt }) => startsAt <= now()) ?? gameweeks[0];
      if (!current) throw new Error('Fantasy Premier League has no gameweeks yet.');
      return current.id;
    },
  };
};
