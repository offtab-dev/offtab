import { readFileSync } from 'node:fs';

/** Everton 2-2 Liverpool, 12 February 2025. The stoppage time in each half is a guess. */
const MATCH = JSON.parse(readFileSync(new URL('demo-match.json', import.meta.url), 'utf8'));

const MINUTE_MS = 60_000;
/** The whole match, with half-time, takes about 10 minutes. */
const SPEED = 12;
const KICK_OFF_DELAY_MS = MINUTE_MS;
const HALF_MINUTES = 45;
const FULL_MINUTES = 90;
const HALF_TIME_MINUTES = 15;

const SECOND_HALF_STARTS = MATCH.firstHalfMinutes + HALF_TIME_MINUTES;
const FULL_TIME = SECOND_HALF_STARTS + MATCH.secondHalfMinutes;

/** The minute on the match clock, which stops for half-time and doesn't show stoppage time. */
const clockAt = (elapsed) => {
  if (elapsed < SECOND_HALF_STARTS) return Math.min(Math.floor(elapsed), HALF_MINUTES);
  const minute = HALF_MINUTES + elapsed - SECOND_HALF_STARTS;
  return Math.min(Math.floor(minute), FULL_MINUTES);
};

/** How long after kick-off a goal was, in minutes. */
const elapsedAtGoal = ({ half, minute }) =>
  half === 1 ? minute : SECOND_HALF_STARTS + minute - HALF_MINUTES;

const statusAt = (elapsed) => {
  if (elapsed < 0) return 'scheduled';
  return elapsed < FULL_TIME ? 'live' : 'finished';
};

const fixtureAt = (now, kickOff) => {
  const elapsed = ((now - kickOff) * SPEED) / MINUTE_MS;
  const status = statusAt(elapsed);
  const scored = MATCH.goals.filter((goal) => elapsedAtGoal(goal) <= elapsed);
  const goals = scored.map(({ side, scorer }) => ({ side, scorer, isOwnGoal: false }));
  const assists = scored.map(({ side, assist }) => ({ side, player: assist }));
  const hasStarted = status !== 'scheduled';
  const scoreOf = (side) => (hasStarted ? goals.filter((goal) => goal.side === side).length : null);
  return {
    // Each replay is a new match, so its alerts are sent again.
    id: kickOff,
    gameweek: MATCH.gameweek,
    kickOff: new Date(kickOff).toISOString(),
    status,
    minute: hasStarted ? clockAt(elapsed) : null,
    home: { ...MATCH.home, score: scoreOf('home') },
    away: { ...MATCH.away, score: scoreOf('away') },
    goals,
    assists,
  };
};

/**
 * Replays one match on a fast clock, with no network. It kicks off a minute after this is called.
 *
 * @returns {import('./source.js').Source}
 */
export const createDemoSource = ({ now = Date.now } = {}) => {
  const kickOff = now() + KICK_OFF_DELAY_MS;
  return {
    speed: SPEED,
    getTeams: async () => [MATCH.home, MATCH.away],
    getFixtures: async ({ gameweek = MATCH.gameweek } = {}) =>
      gameweek === MATCH.gameweek ? [fixtureAt(now(), kickOff)] : [],
    getCurrentGameweek: async () => MATCH.gameweek,
  };
};
