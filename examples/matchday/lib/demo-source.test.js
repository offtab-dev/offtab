import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { createDemoSource } from './demo-source.js';
import { createFplSource } from './fpl-source.js';

const STEP_MS = 1000;
const MINUTE_MS = 60_000;

let now;
let source;

beforeEach(() => {
  now = Date.parse('2026-12-27T15:30:00Z');
  source = createDemoSource({ now: () => now });
});

const readMatch = async () => (await source.getFixtures())[0];

it('replays kick-off, every goal and full time in about 10 minutes', async () => {
  const changes = [];
  const started = now;
  while (changes.at(-1)?.status !== 'finished') {
    const { status, minute, home, away, goals } = await readMatch();
    const score = `${home.score}-${away.score}`;
    const last = changes.at(-1);
    if (status !== last?.status || score !== last.score) {
      changes.push({ status, minute, score, scorer: goals.at(-1)?.scorer });
    }
    now += STEP_MS;
  }
  expect(changes).toEqual([
    { status: 'scheduled', minute: null, score: 'null-null', scorer: undefined },
    { status: 'live', minute: 0, score: '0-0', scorer: undefined },
    { status: 'live', minute: 11, score: '1-0', scorer: 'Beto' },
    { status: 'live', minute: 16, score: '1-1', scorer: 'Mac Allister' },
    { status: 'live', minute: 73, score: '1-2', scorer: 'Salah' },
    { status: 'live', minute: 90, score: '2-2', scorer: 'Tarkowski' },
    { status: 'finished', minute: 90, score: '2-2', scorer: 'Tarkowski' },
  ]);
  const minutes = (now - started) / MINUTE_MS;
  expect(minutes).toBeGreaterThan(10);
  expect(minutes).toBeLessThan(12);
});

it('stops the clock at half-time', async () => {
  now += MINUTE_MS + (55 * MINUTE_MS) / 12;
  expect(await readMatch()).toMatchObject({ status: 'live', minute: 45 });
});

it('is a new match each time, in one gameweek', async () => {
  const gameweek = await source.getCurrentGameweek();
  expect(await source.getFixtures({ gameweek })).toHaveLength(1);
  expect(await source.getFixtures({ gameweek: gameweek + 1 })).toEqual([]);
  const { id } = await readMatch();
  now += MINUTE_MS;
  expect((await readMatch()).id).toBe(id);
  source = createDemoSource({ now: () => now });
  expect((await readMatch()).id).not.toBe(id);
});

/** The names and types of a value's fields. */
const shapeOf = (value) => {
  if (Array.isArray(value)) return value.slice(0, 1).map(shapeOf);
  if (value === null || typeof value !== 'object') return typeof value;
  return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, shapeOf(each)]));
};

it('gives the same shapes as Fantasy Premier League', async () => {
  const answers = { bootstrap: 'bootstrap-static', fixtures: 'fixtures' };
  vi.stubGlobal('fetch', async (url) => {
    const name = url.includes('/fixtures/') ? answers.fixtures : answers.bootstrap;
    return new Response(readFileSync(new URL(`recorded/${name}.json`, import.meta.url)));
  });
  const fpl = createFplSource({ now: () => now });
  now += 5 * MINUTE_MS;
  const live = (await fpl.getFixtures()).find(({ status }) => status === 'live');
  expect(shapeOf(await readMatch())).toEqual(shapeOf(live));
  expect(shapeOf(await source.getTeams())).toEqual(shapeOf(await fpl.getTeams()));
  vi.unstubAllGlobals();
});
