/** Turns Fantasy Premier League's answers into Matchday's shapes. */

/** Reads a field, and says which one is wrong if the site has changed. */
const read = (object, key, type) => {
  const value = object?.[key];
  const isRight = type === 'list' ? Array.isArray(value) : typeof value === type;
  if (!isRight) throw new Error(`"${key}" isn't a ${type}`);
  return value;
};

const readOrNull = (object, key, type) => {
  if (object?.[key] === null) return null;
  return read(object, key, type);
};

const readTeam = (team) => ({
  // Their `id` is given out again each season.
  id: read(team, 'code', 'number'),
  name: read(team, 'name', 'string'),
  shortName: read(team, 'short_name', 'string'),
});

const readGameweek = (event) => {
  const startsAt = Date.parse(read(event, 'deadline_time', 'string'));
  if (Number.isNaN(startsAt)) throw new Error('"deadline_time" isn\'t a date');
  return { id: read(event, 'id', 'number'), startsAt };
};

/** What the other answers refer to by id: teams, players' names and gameweeks. */
export const readSeason = (answer) => ({
  teams: new Map(
    read(answer, 'teams', 'list').map((team) => [read(team, 'id', 'number'), readTeam(team)]),
  ),
  scorers: new Map(
    read(answer, 'elements', 'list').map((player) => [
      read(player, 'id', 'number'),
      read(player, 'web_name', 'string'),
    ]),
  ),
  gameweeks: read(answer, 'events', 'list').map(readGameweek),
});

const readStatus = (fixture) => {
  // `finished` only turns true hours later, once the fantasy points are final.
  if (read(fixture, 'finished_provisional', 'boolean')) return 'finished';
  // `null` when the match has no date yet.
  if (readOrNull(fixture, 'started', 'boolean')) return 'live';
  return 'scheduled';
};

const readSide = (fixture, key, { teams }) => {
  const team = teams.get(read(fixture, key, 'number'));
  if (!team) throw new Error(`"${key}" isn't a team it listed`);
  return { ...team, score: readOrNull(fixture, `${key}_score`, 'number') };
};

const OTHER_SIDE = { home: 'away', away: 'home' };

/** One of a fixture's lists of players, with a player once for each goal or assist. */
const readPlayers = (fixture, identifier, { scorers }) => {
  const list = read(fixture, 'stats', 'list').find((stat) => stat.identifier === identifier);
  if (!list) return [];
  const readPlayer = (side, player) => {
    const name = scorers.get(read(player, 'element', 'number')) ?? null;
    return Array.from({ length: read(player, 'value', 'number') }, () => ({ side, name }));
  };
  return [
    ...read(list, 'h', 'list').flatMap((player) => readPlayer('home', player)),
    ...read(list, 'a', 'list').flatMap((player) => readPlayer('away', player)),
  ];
};

const readGoals = (fixture, season) => [
  ...readPlayers(fixture, 'goals_scored', season).map(({ side, name }) => ({
    side,
    scorer: name,
    isOwnGoal: false,
  })),
  // Listed by the side the player is on, but they count for the other one.
  ...readPlayers(fixture, 'own_goals', season).map(({ side, name }) => ({
    side: OTHER_SIDE[side],
    scorer: name,
    isOwnGoal: true,
  })),
];

const readAssists = (fixture, season) =>
  readPlayers(fixture, 'assists', season).map(({ side, name }) => ({ side, player: name }));

const readFixture = (fixture, season) => {
  const status = readStatus(fixture);
  return {
    id: read(fixture, 'code', 'number'),
    gameweek: readOrNull(fixture, 'event', 'number'),
    kickOff: readOrNull(fixture, 'kickoff_time', 'string'),
    status,
    minute: status === 'scheduled' ? null : read(fixture, 'minutes', 'number'),
    home: readSide(fixture, 'team_h', season),
    away: readSide(fixture, 'team_a', season),
    goals: readGoals(fixture, season),
    assists: readAssists(fixture, season),
  };
};

export const readFixtures = (answer, season) => {
  if (!Array.isArray(answer)) throw new Error("the fixtures aren't a list");
  return answer.map((fixture) => readFixture(fixture, season));
};
