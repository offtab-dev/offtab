import { chmod, mkdir, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAppCatalogue } from './app-catalogue';
import type { AppCatalogue } from './app-catalogue';
import { loadInstalledApps } from './installed-apps';
import type { InstalledApp, InstalledApps } from './installed-apps';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
let root: string;
let appsFolder: string;
let isReady: boolean;
let installedApps: InstalledApps;
let catalogue: AppCatalogue;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'offtab-catalogue-'));
  appsFolder = join(root, 'apps');
  await mkdir(appsFolder);
  isReady = true;
  installedApps = await loadInstalledApps(logger, join(root, 'apps.json'));
  const getStatus = () =>
    Promise.resolve({
      state: isReady ? ('ready' as const) : ('missing' as const),
      path: appsFolder,
    });
  catalogue = createAppCatalogue({ appsDirectory: { getStatus }, installedApps, logger });
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const manifestOf = (name: string, extra: object = {}) =>
  JSON.stringify({ name, version: '1.0.0', displayName: name, description: 'An app.', ...extra });

const addApp = async (folder: string, manifest: string, parent = appsFolder): Promise<void> => {
  await mkdir(join(parent, folder), { recursive: true });
  await writeFile(join(parent, folder, 'app.json'), manifest);
};

const install = (name: string, changes: Partial<InstalledApp> = {}): void => {
  const approved = { permissions: {}, hooks: {} };
  const app: InstalledApp = {
    isEnabled: true,
    folder: name,
    lastSeenVersion: '1.0.0',
    approved,
    revoked: [],
    isDevMode: false,
  };
  installedApps.set(name, { ...app, ...changes });
};

const statesByFolder = async (): Promise<Record<string, string>> => {
  await catalogue.refresh();
  return Object.fromEntries(catalogue.list().map(({ folder, state }) => [folder, state]));
};

it('says when an app that is on asks for more than was agreed to', async () => {
  const needsReview = async (): Promise<boolean | undefined> => {
    await catalogue.refresh();
    return catalogue.list()[0]?.needsReview;
  };
  await addApp('one', manifestOf('one'));
  install('one');
  expect(await needsReview()).toBe(false);
  await addApp('one', manifestOf('one', { permissions: { storage: true } }));
  expect(await needsReview()).toBe(true);
  install('one', { isEnabled: false });
  expect(await needsReview()).toBe(false);
});

it('finds folders with an app.json, and shows them as new', async () => {
  await addApp('one', manifestOf('one'));
  await addApp('.hidden', manifestOf('hidden'));
  await mkdir(join(appsFolder, 'not-an-app'));
  await writeFile(join(appsFolder, 'notes.txt'), '');
  expect(await statesByFolder()).toEqual({ one: 'new' });
});

it('shows the saved state of apps that were approved', async () => {
  await addApp('one', manifestOf('one'));
  await addApp('two', manifestOf('two'));
  install('one');
  install('two', { isEnabled: false });
  expect(await statesByFolder()).toEqual({ one: 'enabled', two: 'disabled' });
});

it("gives each page's own script, or the app's, and the app's styles", async () => {
  const pages = [
    { route: '/', label: 'Home' },
    {
      route: '/settings',
      label: 'Settings',
      entryPoint: './ui/more pages.js',
      mountFunction: 'show',
      settings: true,
    },
  ];
  const ui = { entry: 'ui/index.js', pages, isolation: 'shadow', styles: ['ui/a b.css'] };
  await addApp('one', manifestOf('one', { ui }));
  await catalogue.refresh();
  expect(catalogue.list()[0]).toMatchObject({
    isIsolated: true,
    styles: ['offtab://apps/one/ui/a%20b.css'],
  });
  expect(catalogue.list()[0]?.pages).toEqual([
    {
      route: '/',
      label: 'Home',
      script: 'offtab://apps/one/ui/index.js',
      mountFunction: null,
      isSettings: false,
    },
    {
      route: '/settings',
      label: 'Settings',
      script: 'offtab://apps/one/ui/more%20pages.js',
      mountFunction: 'show',
      isSettings: true,
    },
  ]);
});

it('follows symlinked folders', async () => {
  await addApp('elsewhere', manifestOf('linked'), root);
  await symlink(join(root, 'elsewhere'), join(appsFolder, 'linked'), 'junction');
  expect(await statesByFolder()).toEqual({ linked: 'new' });
  expect(catalogue.list()[0]?.location).toContain(` → ${join(root, 'elsewhere')}`);
});

it('flags every folder that shares a name, even an enabled app', async () => {
  await addApp('one', manifestOf('same'));
  await addApp('two', manifestOf('same'));
  install('same', { folder: 'one' });
  expect(await statesByFolder()).toEqual({ one: 'conflict', two: 'conflict' });
  expect(catalogue.list()[0]?.problems[0]).toContain('two');
});

it('picks up an app.json that is still being copied, once it is complete', async () => {
  await addApp('one', '{ "name": "on');
  expect(await statesByFolder()).toEqual({ one: 'invalid' });
  await addApp('one', manifestOf('one'));
  expect(await statesByFolder()).toEqual({ one: 'new' });
});

it('calls an installed app missing only when its folder has gone', async () => {
  await addApp('one', manifestOf('one'));
  install('one');
  await writeFile(join(appsFolder, 'one', 'app.json'), 'broken');
  expect(await statesByFolder()).toEqual({ one: 'invalid' });
  await rm(join(appsFolder, 'one'), { recursive: true });
  expect(await statesByFolder()).toEqual({ one: 'missing' });
});

it('keeps the name and place of an enabled app while its app.json is broken', async () => {
  await addApp('folder', manifestOf('one'));
  install('one', { folder: 'folder' });
  await catalogue.refresh();
  await addApp('folder', 'broken');
  await catalogue.refresh();
  expect(catalogue.list()).toMatchObject([
    { name: 'one', displayName: 'one', state: 'invalid', isEnabled: true },
  ]);
  expect(catalogue.find('one')).toBeUndefined();
  expect(catalogue.findEnabledPath('one')).toBe(join(appsFolder, 'folder'));

  install('one', { folder: 'folder', isEnabled: false });
  expect(catalogue.findEnabledPath('one')).toBeUndefined();
});

it('keeps an app enabled when its folder is renamed', async () => {
  await addApp('one', manifestOf('one'));
  install('one');
  await rename(join(appsFolder, 'one'), join(appsFolder, 'renamed'));
  expect(await statesByFolder()).toEqual({ renamed: 'enabled' });
  expect(installedApps.getAll().get('one')?.folder).toBe('renamed');
});

it('lists nothing, rather than missing apps, while the apps directory is missing', async () => {
  install('one');
  isReady = false;
  expect(await statesByFolder()).toEqual({});
});

// Windows has no such mode, and root can read anything.
it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
  "lists nothing while the apps directory can't be read",
  async () => {
    install('one');
    await chmod(appsFolder, 0o000);
    expect(await statesByFolder()).toEqual({});
    await chmod(appsFolder, 0o700);
  },
);
