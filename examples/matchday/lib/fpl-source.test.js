import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFplSource } from './fpl-source.js';

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;

/** Saved from the site on 27 December 2026, during Coventry City v Chelsea, without unused fields. */
const recorded = (name) =>
  JSON.parse(readFileSync(new URL(`recorded/${name}.json`, import.meta.url), 'utf8'));

let now;
let season;
let fixtures;
let requests;
let source;

beforeEach(() => {
  now = Date.parse('2026-12-27T15:30:00Z');
  season = recorded('bootstrap-static');
  fixtures = recorded('fixtures');
  requests = [];
  vi.stubGlobal('fetch', async (url) => {
    const path = url.replace('https://fantasy.premierleague.com/api', '');
    requests.push(path);
    return Response.json(path === '/bootstrap-static/' ? season : fixtures);
  });
  source = createFplSource({ now: () => now });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const findMatch = async (home) =>
  (await source.getFixtures({ gameweek: 17 })).find((fixture) => fixture.home.name === home);

it('reads teams, with ids that stay the same every season', async () => {
  const teams = await source.getTeams();
  expect(teams).toHaveLength(20);
  expect(teams).toContainEqual({ id: 11, name: 'Everton', shortName: 'EVE' });
});

it('reads finished, live and upcoming matches, by kick-off', async () => {
  const all = await source.getFixtures({ gameweek: 17 });
  const kickOffs = all.map(({ kickOff }) => kickOff);
  expect(kickOffs).toEqual(kickOffs.toSorted());
  expect(await findMatch('Everton')).toEqual({
    id: 2645358,
    gameweek: 17,
    kickOff: '2026-12-26T15:00:00Z',
    status: 'finished',
    minute: 90,
    home: { id: 11, name: 'Everton', shortName: 'EVE', score: 0 },
    away: { id: 56, name: 'Sunderland', shortName: 'SUN', score: 2 },
    goals: [
      { side: 'away', scorer: 'Sadiki', isOwnGoal: false },
      { side: 'away', scorer: 'N.Angulo', isOwnGoal: false },
    ],
    assists: [
      { side: 'away', player: "O'Nien" },
      { side: 'away', player: 'Tutierov' },
    ],
  });
  const goal = { side: 'away', scorer: 'João Pedro', isOwnGoal: false };
  expect(await findMatch('Coventry City')).toMatchObject({
    status: 'live',
    minute: 70,
    away: { score: 3 },
    goals: [goal, goal, goal],
  });
  expect(await findMatch('Crystal Palace')).toMatchObject({
    status: 'scheduled',
    minute: null,
    home: { score: null },
    goals: [],
  });
});

it('counts an own goal for the other side', async () => {
  const { home, goals, assists } = await findMatch('Aston Villa');
  expect(home.score).toBe(2);
  expect(goals).toEqual([
    { side: 'home', scorer: 'N.Jackson', isOwnGoal: false },
    { side: 'home', scorer: 'Gruev', isOwnGoal: true },
  ]);
  expect(assists).toEqual([{ side: 'home', player: 'Manzambi' }]);
});

it('copes with a match that has no date, and a scorer it has not heard of', async () => {
  Object.assign(fixtures[0], { event: null, kickoff_time: null, started: null });
  fixtures[0].finished_provisional = false;
  season.elements = [];
  const all = await source.getFixtures();
  expect(all.at(-1)).toMatchObject({ gameweek: null, kickOff: null, status: 'scheduled' });
  expect((await findMatch('Everton')).goals[0].scorer).toBeNull();
});

it('works out the gameweek from the deadlines, so a cached answer keeps up', async () => {
  expect(await source.getCurrentGameweek()).toBe(17);
  now = Date.parse('2026-12-26T10:59:59Z');
  expect(await source.getCurrentGameweek()).toBe(16);
  now = Date.parse('2026-08-01T00:00:00Z');
  expect(await source.getCurrentGameweek()).toBe(16);
});

const requestsFor = async (path) => {
  await source.getFixtures({ gameweek: 17 });
  return requests.filter((each) => each === path).length;
};

it('asks for fixtures once a minute while a match is on', async () => {
  const path = '/fixtures/?event=17';
  await Promise.all([source.getFixtures({ gameweek: 17 }), source.getTeams()]);
  expect(requests).toEqual(['/bootstrap-static/', path]);
  now += MINUTE_MS - 1;
  expect(await requestsFor(path)).toBe(1);
  now += 1;
  expect(await requestsFor(path)).toBe(2);
});

it('asks every 10 minutes otherwise, but straight away once a match should start', async () => {
  const path = '/fixtures/?event=17';
  fixtures = fixtures.filter(({ minutes }) => minutes !== 70);
  expect(await requestsFor(path)).toBe(1);
  now += 10 * MINUTE_MS - 1;
  expect(await requestsFor(path)).toBe(1);
  now += 1;
  expect(await requestsFor(path)).toBe(2);

  now = Date.parse('2026-12-27T16:25:00Z');
  expect(await requestsFor(path)).toBe(3);
  now = Date.parse('2026-12-27T16:29:59Z');
  expect(await requestsFor(path)).toBe(3);
  now = Date.parse('2026-12-27T16:30:00Z');
  expect(await requestsFor(path)).toBe(4);
});

it('asks for the teams every 6 hours', async () => {
  await source.getTeams();
  now += 6 * HOUR_MS - 1;
  await source.getTeams();
  expect(requests).toHaveLength(1);
  now += 1;
  await source.getTeams();
  expect(requests).toHaveLength(2);
});

it.each([
  ['a missing list', () => delete season.teams, `"teams" isn't a list`],
  ['a renamed field', () => delete fixtures[0].team_h_score, `"team_h_score" isn't a number`],
  ['an unknown team', () => (fixtures[0].team_a = 99), `"team_a" isn't a team it listed`],
  ['another shape', () => (fixtures = { error: 'no' }), "the fixtures aren't a list"],
])('gives a clear error for %s, and asks again next time', async (_name, change, message) => {
  change();
  await expect(source.getFixtures()).rejects.toThrow(
    `Matchday can't read Fantasy Premier League's answer: ${message}.`,
  );
  season = recorded('bootstrap-static');
  fixtures = recorded('fixtures');
  expect(await source.getFixtures()).toHaveLength(10);
});

it('gives a clear error when the site fails or cannot be reached', async () => {
  // What it says while it updates the game.
  vi.stubGlobal('fetch', async () => new Response('"The game is being updated."', { status: 503 }));
  await expect(source.getTeams()).rejects.toThrow('answered with an error (503)');
  vi.stubGlobal('fetch', async () => new Response('<html>'));
  await expect(source.getTeams()).rejects.toThrow("Matchday can't read");
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));
  await expect(source.getTeams()).rejects.toThrow("Couldn't reach Fantasy Premier League.");
});
