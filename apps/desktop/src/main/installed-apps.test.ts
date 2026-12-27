import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadInstalledApps } from './installed-apps';
import type { InstalledApp } from './installed-apps';

const APP: InstalledApp = {
  isEnabled: true,
  folder: 'rain-check',
  lastSeenVersion: '0.1.0',
  approved: { permissions: { notifications: true }, hooks: { onInstall: 'node setup.js' } },
  revoked: ['notifications'],
  isDevMode: true,
};

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
let folder: string;
let file: string;

beforeEach(async () => {
  vi.clearAllMocks();
  folder = await mkdtemp(join(tmpdir(), 'offtab-installed-apps-'));
  file = join(folder, 'apps.json');
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

const load = () => loadInstalledApps(logger, file);

it('starts empty, without a warning, when there is no file', async () => {
  expect((await load()).getAll().size).toBe(0);
  expect(logger.warn).not.toHaveBeenCalled();
});

it('remembers apps after a restart, until they are removed', async () => {
  const apps = await load();
  apps.set('rain-check', APP);
  apps.set('constructor', { ...APP, isEnabled: false, approved: null });
  expect([...(await load()).getAll()]).toEqual([...apps.getAll()]);

  apps.remove('rain-check');
  expect([...(await load()).getAll().keys()]).toEqual(['constructor']);
});

it('reads a file saved before dev mode and turning off permissions existed', async () => {
  const old = { ...APP, isDevMode: undefined, revoked: undefined };
  await writeFile(file, JSON.stringify({ 'rain-check': old }));
  const expected = { ...APP, isDevMode: false, revoked: [] };
  expect((await load()).getAll().get('rain-check')).toEqual(expected);
});

it.each([
  '{ "rain-check": ',
  '[]',
  '{ "rain-check": { "isEnabled": "yes" } }',
  JSON.stringify({ '../outside': APP }),
])('backs up a corrupt file and starts empty: %s', async (text) => {
  await writeFile(file, text);
  const apps = await load();
  expect(apps.getAll().size).toBe(0);
  expect(logger.warn).toHaveBeenCalledOnce();
  expect(apps.wasReset).toBe(true);

  apps.set('rain-check', APP);
  const backup = (await readdir(folder)).find((name) => name.includes('corrupt'));
  expect(await readFile(join(folder, backup ?? ''), 'utf8')).toBe(text);
  expect((await load()).getAll().get('rain-check')).toEqual(APP);
});
