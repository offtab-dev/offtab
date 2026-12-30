import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsableApp } from './app-catalogue';
import type { AppSummary } from '../shared/app-summary';
import { OfftabError } from '../shared/errors';
import { approvalFor } from './app-approval';
import { AppLifecycle } from './app-lifecycle';
import { CLOSING_CODE } from './command-runner';
import type { CommandResult } from './command-runner';
import type { HookRun } from './hook-runner';
import type { InstalledApp } from './installed-apps';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

const manifestWith = (setup: object, version = '1.0.0') =>
  manifestSchema.parse({
    name: 'hello',
    version,
    displayName: 'Hello',
    description: 'Hi.',
    setup,
  });

const ALL_HOOKS = {
  onInstall: 'install',
  onUpdate: 'update',
  onEnable: 'enable',
  onEnableTimeout: 60,
  onDisable: 'disable',
  onUninstall: 'uninstall',
};

let app: UsableApp | undefined;
let saved: Map<string, InstalledApp>;
let listed: AppSummary[];
let deleteData: ReturnType<typeof vi.fn<(name: string) => Promise<void>>>;
let steps: string[];
/** What each hook could use while it ran, before it was saved. */
let pendingInHooks: boolean[];
let runs: HookRun[];
let results: Partial<Record<string, CommandResult>>;
let isClosing: boolean;
let buildResult: () => Promise<void>;
let lifecycle: AppLifecycle;

const setManifest = (setup: object, version?: string): void => {
  app = { folder: 'hello', path: '/apps/hello', manifest: manifestWith(setup, version) };
};
const currentApproval = () => approvalFor(app?.manifest ?? manifestWith({}));
const commandsRun = () => runs.map(({ command }) => command);

beforeEach(() => {
  vi.clearAllMocks();
  saved = new Map();
  listed = [];
  deleteData = vi.fn(() => Promise.resolve());
  steps = [];
  pendingInHooks = [];
  runs = [];
  results = {};
  isClosing = false;
  buildResult = () => Promise.resolve();
  setManifest(ALL_HOOKS);
  lifecycle = new AppLifecycle({
    backends: {
      hold: (name) => {
        steps.push(`hold ${name}`);
        return Promise.resolve();
      },
      release: (name) => steps.push(`release ${name}`),
      sync: () => steps.push('sync'),
    },
    builder: {
      build: () => {
        steps.push('build');
        return buildResult();
      },
    },
    catalogue: { find: () => app, list: () => listed, refresh: () => Promise.resolve() },
    deleteData,
    installedApps: {
      getAll: () => saved,
      set: (name, value) => saved.set(name, value),
      remove: (name) => saved.delete(name),
    },
    hooks: {
      run: (run) => {
        runs.push(run);
        steps.push(run.command);
        pendingInHooks.push(lifecycle.findPending('hello') !== undefined);
        if (isClosing) return Promise.reject(new OfftabError(CLOSING_CODE, 'Offtab is closing.'));
        return Promise.resolve(results[run.hook] ?? { outcome: 'ok' });
      },
    },
    logger,
  });
});

describe('enable', () => {
  it('runs onInstall then onEnable for a new app, and only onEnable after that', async () => {
    await lifecycle.enable('hello', await lifecycle.getReview('hello'));
    expect(commandsRun()).toEqual(['install', 'enable']);
    expect(runs.map(({ timeoutMs }) => timeoutMs)).toEqual([300_000, 60_000]);
    expect(saved.get('hello')?.isEnabled).toBe(true);

    await lifecycle.disable('hello');
    await lifecycle.enable('hello');
    expect(commandsRun()).toEqual(['install', 'enable', 'disable', 'enable']);
  });

  it('approves a change to an app that is on, without turning it off', async () => {
    await lifecycle.enable('hello', currentApproval());
    setManifest({ ...ALL_HOOKS, onUpdate: 'new update' }, '2.0.0');
    await expect(lifecycle.enable('hello')).rejects.toMatchObject({ code: 'APP_NEEDS_REVIEW' });
    steps = [];
    await lifecycle.enable('hello', currentApproval());
    expect(steps).toEqual(['hold hello', 'new update', 'build', 'release hello']);
    expect(saved.get('hello')).toMatchObject({ isEnabled: true, lastSeenVersion: '2.0.0' });
  });

  it('builds between onInstall and onEnable, and stays off if that fails', async () => {
    buildResult = () => Promise.reject(new Error('no build'));
    await expect(lifecycle.enable('hello', currentApproval())).rejects.toThrow('no build');
    expect(steps).toEqual(['install', 'build', 'release hello']);
    expect(saved.get('hello')?.isEnabled).toBe(false);

    buildResult = () => Promise.resolve();
    steps = [];
    await lifecycle.enable('hello');
    expect(steps).toEqual(['build', 'enable', 'release hello']);
  });

  it('builds nothing until the app is reviewed', async () => {
    await expect(lifecycle.enable('hello')).rejects.toMatchObject({ code: 'APP_NEEDS_REVIEW' });
    expect(steps).not.toContain('build');
  });

  it('needs no review when an app asks for less', async () => {
    await lifecycle.enable('hello', currentApproval());
    await lifecycle.disable('hello');
    setManifest({ onEnable: 'enable' });
    await lifecycle.enable('hello');
    expect(saved.get('hello')?.approved).toEqual(currentApproval());
  });

  it('lets the hooks use what was just agreed to, but only until they finish', async () => {
    results.onEnable = { outcome: 'failed', exitCode: 1 };
    await expect(lifecycle.enable('hello', currentApproval())).rejects.toThrow('onEnable failed');
    expect(lifecycle.findPending('hello')).toBeUndefined();
    results = {};
    await lifecycle.enable('hello');
    await lifecycle.disable('hello');
    expect(commandsRun()).toEqual(['install', 'enable', 'enable', 'disable']);
    expect(pendingInHooks).toEqual([true, true, true, false]);
  });

  it('runs nothing until the app is reviewed', async () => {
    await expect(lifecycle.enable('hello')).rejects.toMatchObject({ code: 'APP_NEEDS_REVIEW' });
    expect(runs).toEqual([]);
  });

  it('asks for another review when a command changed after the last one', async () => {
    const reviewed = currentApproval();
    setManifest({ ...ALL_HOOKS, onInstall: 'something else' });
    await expect(lifecycle.enable('hello', reviewed)).rejects.toMatchObject({
      code: 'APP_NEEDS_REVIEW',
    });
    expect(runs).toEqual([]);
  });

  it('leaves the app new when onInstall fails', async () => {
    results.onInstall = { outcome: 'failed', exitCode: 1 };
    await expect(lifecycle.enable('hello', currentApproval())).rejects.toMatchObject({
      code: 'APP_HOOK_FAILED',
    });
    expect(saved.size).toBe(0);
  });

  it('leaves the app disabled when onEnable runs out of time', async () => {
    results.onEnable = { outcome: 'timeout' };
    await expect(lifecycle.enable('hello', currentApproval())).rejects.toThrow('60 seconds');
    expect(saved.get('hello')).toMatchObject({ isEnabled: false });
  });

  it('runs onUpdate first when the version changed while the app was off', async () => {
    await lifecycle.enable('hello', currentApproval());
    await lifecycle.disable('hello');
    setManifest(ALL_HOOKS, '2.0.0');
    results.onUpdate = { outcome: 'failed', exitCode: 1 };
    await expect(lifecycle.enable('hello')).rejects.toThrow('onUpdate failed');
    expect(saved.get('hello')).toMatchObject({ isEnabled: false, lastSeenVersion: '1.0.0' });

    results = {};
    await lifecycle.enable('hello');
    expect(commandsRun().slice(-3)).toEqual(['update', 'update', 'enable']);
    expect(saved.get('hello')).toMatchObject({ isEnabled: true, lastSeenVersion: '2.0.0' });
  });

  it('refuses an app that is missing or has a problem', async () => {
    app = undefined;
    await expect(lifecycle.enable('hello')).rejects.toMatchObject({ code: 'APP_UNAVAILABLE' });
  });

  it('refuses a second change while the first is running', async () => {
    const first = lifecycle.enable('hello', currentApproval());
    await expect(lifecycle.disable('hello')).rejects.toMatchObject({ code: 'APP_BUSY' });
    await first;
  });
});

it('disables the app even when onDisable fails', async () => {
  await lifecycle.enable('hello', currentApproval());
  results.onDisable = { outcome: 'failed', exitCode: 1 };
  await lifecycle.disable('hello');
  expect(saved.get('hello')?.isEnabled).toBe(false);
  expect(logger.warn).toHaveBeenCalledOnce();
});

it('stops the backend while onDisable and onUpdate run', async () => {
  await lifecycle.enable('hello', currentApproval());
  setManifest(ALL_HOOKS, '1.1.0');
  steps = [];
  await lifecycle.updateChanged();
  expect(steps).toEqual(['hold hello', 'update', 'release hello']);

  steps = [];
  await lifecycle.disable('hello');
  expect(steps).toEqual(['hold hello', 'disable', 'release hello']);
});

it('asks about a backend even when the app forgot the permission', () => {
  const manifest = manifestSchema.parse({ ...manifestWith({}), backend: { entryPoint: 'a.js' } });
  expect(approvalFor(manifest).permissions.backend).toBe(true);
  expect(approvalFor(manifestWith({})).permissions.backend).toBe(false);
});

it('disables with the approved command, not one added since', async () => {
  await lifecycle.enable('hello', currentApproval());
  setManifest({ ...ALL_HOOKS, onDisable: 'something else' });
  await lifecycle.disable('hello');
  expect(commandsRun().at(-1)).toBe('disable');
});

it.each([
  [true, '1'],
  [false, '0'],
])('uninstalls and forgets the app (keep data: %s)', async (shouldKeepData, value) => {
  await lifecycle.enable('hello', currentApproval());
  await lifecycle.uninstall('hello', shouldKeepData);
  expect(commandsRun().slice(-2)).toEqual(['disable', 'uninstall']);
  expect(runs.at(-1)).toMatchObject({ env: { KEEP_DATA: value }, timeoutMs: 120_000 });
  expect(saved.size).toBe(0);
});

it('keeps a permission off until the user turns it back on', async () => {
  await lifecycle.enable('hello', currentApproval());
  lifecycle.setPermission('hello', 'notifications', false);
  lifecycle.setPermission('hello', 'storage', false);
  expect(steps.at(-1)).toBe('sync');

  const disabling = lifecycle.disable('hello');
  expect(() => {
    lifecycle.setPermission('hello', 'storage', true);
  }).toThrow('Try again');
  await disabling;
  setManifest(ALL_HOOKS, '2.0.0');
  await lifecycle.enable('hello', currentApproval());
  expect(lifecycle.getApproval('hello').revoked).toEqual(['notifications', 'storage']);

  lifecycle.setPermission('hello', 'notifications', true);
  expect(lifecycle.getApproval('hello').revoked).toEqual(['storage']);
});

it('uninstalls no app when one of them is busy', async () => {
  await lifecycle.enable('hello', currentApproval());
  const disabling = lifecycle.disable('hello');
  await expect(lifecycle.uninstallAll(['other', 'hello'], true)).rejects.toMatchObject({
    code: 'APP_BUSY',
  });
  await disabling;
  expect(commandsRun()).not.toContain('uninstall');
  expect(saved.size).toBe(1);

  await lifecycle.uninstallAll(['hello'], true);
  expect(saved.size).toBe(0);
});

describe('updateChanged', () => {
  const updatesRun = () => commandsRun().filter((command) => command.includes('update'));

  beforeEach(async () => {
    await lifecycle.enable('hello', currentApproval());
  });

  it.each([undefined, { outcome: 'failed', exitCode: 1 } as const])(
    'runs onUpdate once for a new version (result: %o)',
    async (result) => {
      if (result) results.onUpdate = result;
      await lifecycle.updateChanged();
      expect(updatesRun()).toEqual([]);

      setManifest(ALL_HOOKS, '1.1.0');
      // The second call comes from the next scan, while the first is still running.
      await Promise.all([lifecycle.updateChanged(), lifecycle.updateChanged()]);
      await lifecycle.updateChanged();
      expect(updatesRun()).toEqual(['update']);
      expect(saved.get('hello')).toMatchObject({ isEnabled: true, lastSeenVersion: '1.1.0' });
    },
  );

  it('runs onUpdate again if Offtab closed before it finished', async () => {
    setManifest(ALL_HOOKS, '1.1.0');
    isClosing = true;
    await lifecycle.updateChanged();
    expect(saved.get('hello')).toMatchObject({ lastSeenVersion: '1.0.0' });

    isClosing = false;
    await lifecycle.updateChanged();
    expect(updatesRun()).toEqual(['update', 'update']);
    expect(saved.get('hello')).toMatchObject({ lastSeenVersion: '1.1.0' });
  });

  it('waits for a review when the onUpdate command changed', async () => {
    setManifest({ ...ALL_HOOKS, onUpdate: 'new update' }, '1.1.0');
    await lifecycle.updateChanged();
    expect(updatesRun()).toEqual([]);

    await lifecycle.disable('hello');
    await lifecycle.enable('hello', currentApproval());
    expect(updatesRun()).toEqual(['new update']);
  });

  it('leaves a disabled app until it is next enabled', async () => {
    await lifecycle.disable('hello');
    setManifest(ALL_HOOKS, '1.1.0');
    await lifecycle.updateChanged();
    expect(updatesRun()).toEqual([]);
  });
});

describe('forget', () => {
  const summaryWith = (state: AppSummary['state']): AppSummary => ({
    name: 'hello',
    folder: 'hello',
    location: '~/offtab-apps/hello',
    displayName: 'Hello',
    version: '1.0.0',
    description: null,
    icon: null,
    color: null,
    chosenColor: null,
    pages: [],
    isIsolated: false,
    styles: [],
    state,
    isEnabled: state === 'enabled',
    needsReview: false,
    problems: [],
  });

  it.each([true, false])('forgets a missing app (keep data: %s)', async (shouldKeepData) => {
    await lifecycle.enable('hello', currentApproval());
    listed = [summaryWith('missing')];
    await lifecycle.forget('hello', shouldKeepData);
    expect(saved.size).toBe(0);
    expect(deleteData).toHaveBeenCalledTimes(shouldKeepData ? 0 : 1);
    expect(steps.slice(-2)).toEqual(['hold hello', 'release hello']);
  });

  it('keeps the app and its data when the folder is back', async () => {
    await lifecycle.enable('hello', currentApproval());
    listed = [summaryWith('enabled')];
    await expect(lifecycle.forget('hello', false)).rejects.toMatchObject({
      code: 'APP_NOT_MISSING',
    });
    expect(deleteData).not.toHaveBeenCalled();
    expect(saved.size).toBe(1);
  });
});

describe('getApproval', () => {
  it("gives what was agreed to while the app is on, and what it asks for when it's off", async () => {
    const agreed = { ...currentApproval(), revoked: [] };
    expect(lifecycle.getApproval('hello')).toEqual(agreed);
    await lifecycle.enable('hello', currentApproval());

    setManifest({ onEnable: 'changed' });
    expect(lifecycle.getApproval('hello')).toEqual(agreed);
    app = undefined;
    expect(lifecycle.getApproval('hello')).toEqual(agreed);

    setManifest({ onEnable: 'changed' });
    await lifecycle.disable('hello');
    expect(lifecycle.getApproval('hello').hooks).toEqual({ onEnable: 'changed' });
    app = undefined;
    expect(() => lifecycle.getApproval('hello')).toThrow("can't use this app");
  });
});
