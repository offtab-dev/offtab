import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApi } from './api.js';
import { createSourcePicker } from './source-picker.js';

let config;
let api;
let checkNow;

beforeEach(() => {
  config = { source: 'demo' };
  checkNow = vi.fn();
  const pickSource = createSourcePicker({ getAppConfig: async () => config });
  const answer = createApi({ pickSource, checkNow });
  api = (url, method = 'GET') => answer({ method, url });
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-27T15:30:00Z') });
  vi.stubGlobal('fetch', async (url) => {
    const name = url.includes('/fixtures/') ? 'fixtures' : 'bootstrap-static';
    return new Response(readFileSync(new URL(`recorded/${name}.json`, import.meta.url)));
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('gives the status, teams and fixtures', async () => {
  expect(await api('/api/status')).toEqual({ status: 200, body: { source: 'demo', gameweek: 15 } });
  const teams = await api('/api/teams');
  expect(teams.body.map(({ name }) => name)).toEqual(['Everton', 'Liverpool']);
  const season = await api('/api/fixtures');
  expect(season.body).toMatchObject([{ status: 'scheduled', home: { name: 'Everton' } }]);
  expect(await api('/api/fixtures?gameweek=15')).toEqual(season);
  expect(await api('/api/fixtures?gameweek=16')).toEqual({ status: 200, body: [] });
});

it.each(['', '0', '1.5', '100', '1&event=2x', 'next'])(
  'refuses "%s" as a gameweek',
  async (text) => {
    const { status } = await api(`/api/fixtures?gameweek=${encodeURIComponent(text)}`);
    expect(status).toBe(400);
  },
);

it("says when there's nothing at a path", async () => {
  expect((await api('/api/players')).status).toBe(404);
});

it('checks for alerts when asked', async () => {
  expect((await api('/api/check')).status).toBe(404);
  expect(checkNow).not.toHaveBeenCalled();
  expect((await api('/api/check', 'POST')).status).toBe(200);
  expect(checkNow).toHaveBeenCalledOnce();
});

it('changes source with the settings, and starts a new demo match each time', async () => {
  const readFirst = async () => (await api('/api/fixtures')).body[0];
  const first = await readFirst();
  vi.advanceTimersByTime(1000);
  expect((await readFirst()).id).toBe(first.id);

  config = { source: 'fpl' };
  expect((await api('/api/status')).body).toEqual({ source: 'fpl', gameweek: 17 });
  expect((await api('/api/teams')).body).toHaveLength(20);

  config = { source: 'demo' };
  expect((await readFirst()).id).not.toBe(first.id);
});

it('passes on why it failed, and works again afterwards', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  config = { source: 'fpl' };
  const { fetch } = globalThis;
  vi.stubGlobal('fetch', async () => new Response('', { status: 503 }));
  const message = 'Fantasy Premier League answered with an error (503).';
  expect(await api('/api/teams')).toEqual({ status: 502, body: { message } });
  expect(log).toHaveBeenCalledWith(`${message}\n`);
  vi.stubGlobal('fetch', fetch);
  expect((await api('/api/teams')).status).toBe(200);
});
