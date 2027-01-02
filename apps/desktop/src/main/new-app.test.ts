import { mkdir, mkdtemp, readdir, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAppCatalogue } from './app-catalogue';
import type { AppCatalogue } from './app-catalogue';
import type { InstalledApp } from './installed-apps';
import { createNewApps } from './new-app';
import type { NewApps } from './new-app';

const TEMPLATE = join(import.meta.dirname, '../../../../templates/starter');
const EXAMPLES = join(import.meta.dirname, '../../../../examples');
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

let apps: string;
let installed: Map<string, InstalledApp>;
let catalogue: AppCatalogue;
let addApp: NewApps['addApp'];
let addExample: NewApps['addExample'];

const createFor = (state: 'ready' | 'missing', sources = {}): NewApps => {
  const appsDirectory = { getStatus: () => Promise.resolve({ state, path: apps }) };
  const installedApps = {
    wasReset: false,
    getAll: () => installed,
    set: vi.fn(),
    remove: vi.fn(),
  };
  catalogue = createAppCatalogue({ appsDirectory, installedApps, logger });
  const folders = { template: TEMPLATE, examples: EXAMPLES, ...sources };
  return createNewApps({ appsDirectory, catalogue, ...folders });
};

beforeEach(async () => {
  apps = await mkdtemp(join(tmpdir(), 'offtab-add-app-'));
  installed = new Map();
  ({ addApp, addExample } = createFor('ready'));
});

afterEach(async () => {
  await rm(apps, { recursive: true, force: true });
});

it('makes a new app that Offtab finds straight away', async () => {
  const folder = join(apps, 'rain-check');
  expect(await addApp(' Rain Check ')).toEqual({ name: 'rain-check', location: folder });
  expect(catalogue.list()).toMatchObject([
    { name: 'rain-check', displayName: 'Rain Check', state: 'new', isEnabled: false },
  ]);
  expect(await readFile(join(folder, 'AGENTS.md'), 'utf8')).toContain('# Write an Offtab app');
});

it('refuses a name that no app can have', async () => {
  await expect(addApp('3D')).rejects.toMatchObject({ code: 'APP_NAME_INVALID' });
  expect(await readdir(apps)).toEqual([]);
});

it('refuses the name of an app in another folder', async () => {
  await addApp('Rain check');
  await rename(join(apps, 'rain-check'), join(apps, 'weather'));
  await expect(addApp('Rain check')).rejects.toMatchObject({ code: 'APP_NAME_TAKEN' });
  expect(await readdir(apps)).toEqual(['weather']);
});

it('refuses the name of an approved app whose folder has gone', async () => {
  const approved = { permissions: {}, hooks: {} } as InstalledApp['approved'];
  const app = { folder: 'rain-check', isEnabled: true, lastSeenVersion: '1.0.0', revoked: [] };
  installed.set('rain-check', { ...app, approved });
  await expect(addApp('Rain check')).rejects.toMatchObject({ code: 'APP_NAME_TAKEN' });
  expect(await readdir(apps)).toEqual([]);
});

it("refuses a folder that's there but isn't an app", async () => {
  await mkdir(join(apps, 'rain-check'));
  await expect(addApp('Rain check')).rejects.toMatchObject({ code: 'APP_NAME_TAKEN' });
  expect(await readdir(join(apps, 'rain-check'))).toEqual([]);
});

it('makes one app when asked twice at once', async () => {
  const results = await Promise.allSettled([addApp('Rain check'), addApp('rain-check')]);
  expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
  expect(await readdir(apps)).toEqual(['rain-check']);
});

it('says when the app cannot be made, and leaves nothing behind', async () => {
  const nowhere = join(apps, 'nowhere');
  const failing = createFor('ready', { template: nowhere, examples: nowhere });
  await expect(failing.addApp('Rain check')).rejects.toMatchObject({ code: 'APP_NOT_CREATED' });
  await expect(failing.addExample('umbrella')).rejects.toMatchObject({ code: 'APP_NOT_CREATED' });
  expect(await readdir(apps)).toEqual([]);
});

it("doesn't make the apps folder again when it has gone", async () => {
  const missing = { code: 'APPS_DIRECTORY_MISSING' };
  await expect(createFor('missing').addApp('Rain check')).rejects.toMatchObject(missing);
  await expect(createFor('missing').addExample('umbrella')).rejects.toMatchObject(missing);
});

it('adds an example, which is off until the user turns it on', async () => {
  const location = join(apps, 'umbrella');
  expect(await addExample('umbrella')).toEqual({ name: 'umbrella', location });
  expect(catalogue.list()).toMatchObject([
    { name: 'umbrella', displayName: 'Umbrella', state: 'new', isEnabled: false },
  ]);
});

it("refuses an example that's there already, or has the name of an app that has gone", async () => {
  await addApp('Umbrella');
  await expect(addExample('umbrella')).rejects.toMatchObject({ code: 'APP_NAME_TAKEN' });
  const app = { folder: 'corkboard', isEnabled: true, lastSeenVersion: '1.0.0', revoked: [] };
  installed.set('corkboard', { ...app, approved: { permissions: {}, hooks: {} } });
  await expect(addExample('corkboard')).rejects.toMatchObject({ code: 'APP_NAME_TAKEN' });
  expect(await readdir(apps)).toEqual(['umbrella']);
});

it('adds an example once when asked twice at once', async () => {
  const results = await Promise.allSettled([addExample('umbrella'), addApp('Umbrella')]);
  expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
});
