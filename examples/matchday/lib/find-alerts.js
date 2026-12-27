/** Works out what to say about a match, from what it was like at the last check. */

const MINUTE_MS = 60_000;
/** Offtab may have been closed when the match started. After this, it's too late to say so. */
const LATEST_KICK_OFF_ALERT = 15;

const STAGES = ['scheduled', 'live', 'finished'];
const NOT_STARTED = {
  status: 'scheduled',
  minute: 0,
  score: { home: 0, away: 0 },
  scorers: { home: [], away: [] },
  isSoonSent: false,
};

const nameGoal = ({ scorer, isOwnGoal }) =>
  isOwnGoal ? `Own goal by ${scorer}.` : `Scored by ${scorer}.`;

/** The part of a fixture that's saved until the next check. */
const summarise = ({ status, minute, home, away, goals }) => {
  const scorersOf = (side) =>
    goals.filter((goal) => goal.side === side && goal.scorer !== null).map(nameGoal);
  return {
    status,
    minute: minute ?? 0,
    score: { home: home.score ?? 0, away: away.score ?? 0 },
    scorers: { home: scorersOf('home'), away: scorersOf('away') },
    isSoonSent: false,
  };
};

/** FPL's servers don't all update together, so an answer can be older than the last one. */
const isOlder = (current, seen) => {
  if (current.status !== seen.status) {
    return STAGES.indexOf(current.status) < STAGES.indexOf(seen.status);
  }
  return current.minute < seen.minute;
};

/** A goal can be taken away again. That only counts once the match has moved on. */
const latestScore = (current, seen) => {
  if (current.minute > seen.minute) return current.score;
  return {
    home: Math.max(current.score.home, seen.score.home),
    away: Math.max(current.score.away, seen.score.away),
  };
};

/** Who scored, if it's certain: scorers can appear later than their goals, and in any order. */
const findScorer = (side, current, seen) => {
  const added = [...current.scorers[side]];
  if (added.length !== current.score[side]) return undefined;
  for (const scorer of seen.scorers[side]) {
    const index = added.indexOf(scorer);
    if (index !== -1) added.splice(index, 1);
  }
  return added.length === 1 ? added[0] : undefined;
};

const showScore = ({ home, away }) => `${home.name} ${home.score}-${away.score} ${away.name}`;

const findStartingSoon = (fixture, seen, { minutesBefore }, now) => {
  const minutes = Math.ceil((Date.parse(fixture.kickOff) - now) / MINUTE_MS);
  if (fixture.status !== 'scheduled' || seen.isSoonSent) return [];
  if (minutes <= 0 || minutes > minutesBefore) return [];
  const time = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  const body = `${fixture.home.name} v ${fixture.away.name} kicks off in ${time}.`;
  return [{ kind: 'startingSoon', title: 'Starting soon', body }];
};

const findKickOff = (fixture, seen) => {
  if (fixture.status !== 'live' || seen.status !== 'scheduled') return [];
  if (fixture.minute > LATEST_KICK_OFF_ALERT) return [];
  const body = `${fixture.home.name} v ${fixture.away.name}`;
  return [{ kind: 'kickOff', title: 'Kick-off', body }];
};

/** One for each goal. They all have the latest score, as their order isn't known. */
const findGoals = (side, fixture, current, seen) => {
  const count = Math.max(current.score[side] - seen.score[side], 0);
  const scorer = count === 1 ? findScorer(side, current, seen) : undefined;
  const score = showScore(fixture);
  const body = scorer === undefined ? score : `${score}. ${scorer}`;
  const goal = { kind: 'goals', title: `Goal for ${fixture[side].name}`, body };
  return Array.from({ length: count }, () => goal);
};

const findFullTime = (fixture, seen) => {
  if (fixture.status !== 'finished' || seen.status === 'finished') return [];
  return [{ kind: 'fullTime', title: 'Full time', body: showScore(fixture) }];
};

/**
 * `saved` is what this gave as `seen` at the last check, if there was one. A match that's first seen
 * after kick-off is followed from there, with nothing about what came before.
 */
export const findAlerts = (fixture, saved, settings, now) => {
  const current = summarise(fixture);
  if (!saved && current.status !== 'scheduled') return { seen: current, alerts: [] };
  const seen = saved ?? NOT_STARTED;
  if (isOlder(current, seen)) return { seen, alerts: [] };

  const alerts = [
    ...findStartingSoon(fixture, seen, settings, now),
    ...findKickOff(fixture, seen),
    ...findGoals('home', fixture, current, seen),
    ...findGoals('away', fixture, current, seen),
    ...findFullTime(fixture, seen),
  ].filter(({ kind }) => settings[kind]);
  const isSoonSent = seen.isSoonSent || alerts.some(({ kind }) => kind === 'startingSoon');
  return { seen: { ...current, score: latestScore(current, seen), isSoonSent }, alerts };
};
