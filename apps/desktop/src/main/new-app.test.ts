import { mkdir, mkdtemp, readdir, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAppCatalogue } from './app-catalogue';
import type { AppCatalogue } from './app-catalogue';
import type { InstalledApp } from './installed-apps';
import { createAddApp } from './new-app';
import type { AddApp } from './new-app';

const TEMPLATE = join(import.meta.dirname, '../../../../templates/starter');
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

let apps: string;
let installed: Map<string, InstalledApp>;
let catalogue: AppCatalogue;
let addApp: AddApp;

const createFor = (state: 'ready' | 'missing', template = TEMPLATE): AddApp => {
  const appsDirectory = { getStatus: () => Promise.resolve({ state, path: apps }) };
  const installedApps = {
    wasReset: false,
    getAll: () => installed,
    set: vi.fn(),
    remove: vi.fn(),
  };
  catalogue = createAppCatalogue({ appsDirectory, installedApps, logger });
  return createAddApp({ appsDirectory, catalogue, template });
};

beforeEach(async () => {
  apps = await mkdtemp(join(tmpdir(), 'offtab-add-app-'));
  installed = new Map();
  addApp = createFor('ready');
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
  const failing = createFor('ready', join(apps, 'no-template'));
  await expect(failing('Rain check')).rejects.toMatchObject({ code: 'APP_NOT_CREATED' });
  expect(await readdir(apps)).toEqual([]);
});

it("doesn't make the apps folder again when it has gone", async () => {
  await expect(createFor('missing')('Rain check')).rejects.toMatchObject({
    code: 'APPS_DIRECTORY_MISSING',
  });
});
