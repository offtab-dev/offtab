import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { beforeEach, expect, it, vi } from 'vitest';
import type { AppSummary } from '../shared/app-summary';
import type { BackendStatus } from '../shared/backend-status';
import { AppBackends } from './app-backends';
import type { UsableApp } from './app-catalogue';
import type { Backends } from './backends';
import type { InstalledApp } from './installed-apps';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

let isListed: boolean;
let isEnabled: boolean;
let isReviewed: boolean;
let isRevoked: boolean;
let app: UsableApp | undefined;
let running: string[];
let status: BackendStatus | undefined;
let run: ReturnType<typeof vi.fn<Backends['run']>>;
let stop: ReturnType<typeof vi.fn<Backends['stop']>>;
let appBackends: AppBackends;

const setBackend = (backend?: object): void => {
  const details = { name: 'hello', version: '1.0.0', displayName: 'Hello', description: 'Hi.' };
  const manifest = manifestSchema.parse({ ...details, ...(backend && { backend }) });
  app = { folder: 'hello', path: '/apps/hello', manifest };
};

beforeEach(() => {
  vi.clearAllMocks();
  isListed = true;
  isEnabled = true;
  isReviewed = true;
  isRevoked = false;
  running = [];
  status = undefined;
  run = vi.fn();
  stop = vi.fn(() => Promise.resolve());
  setBackend({ entryPoint: 'server.js' });
  appBackends = new AppBackends({
    backends: { names: () => running, run, stop, statusOf: () => status },
    catalogue: {
      find: () => app,
      list: () => (isListed ? [{ name: 'hello', isEnabled } as AppSummary] : []),
    },
    installedApps: {
      getAll: () => {
        const approved = { permissions: { backend: isReviewed }, hooks: {} };
        const saved = { isEnabled, folder: 'hello', lastSeenVersion: '1.0.0', isDevMode: false };
        const revoked: InstalledApp['revoked'] = isRevoked ? ['backend'] : [];
        return new Map<string, InstalledApp>([['hello', { ...saved, approved, revoked }]]);
      },
    },
    logger,
  });
});

it('runs the backend of an app that is on', () => {
  appBackends.sync();
  const details = { name: 'hello', path: '/apps/hello', config: app?.manifest.backend };
  expect(run).toHaveBeenCalledWith(details, '1.0.0');
});

it('stops the backend when the app is off, or has none now', () => {
  running = ['hello'];
  isEnabled = false;
  appBackends.sync();
  expect(stop).toHaveBeenCalledTimes(1);

  isEnabled = true;
  setBackend();
  appBackends.sync();
  expect(stop).toHaveBeenCalledTimes(2);
  expect(run).not.toHaveBeenCalled();
});

it('leaves it alone while app.json is broken or the apps directory is missing', () => {
  running = ['hello'];
  app = undefined;
  appBackends.sync();
  isListed = false;
  appBackends.sync();
  expect(run).not.toHaveBeenCalled();
  expect(stop).not.toHaveBeenCalled();
});

it("doesn't run a backend added since the review, and says so once", () => {
  isReviewed = false;
  appBackends.sync();
  appBackends.sync();
  expect(run).not.toHaveBeenCalled();
  expect(logger.warn).toHaveBeenCalledOnce();
});

it('stops a backend that lost its permission, and hides its status', () => {
  isRevoked = true;
  appBackends.sync();
  expect(run).not.toHaveBeenCalled();
  expect(stop).toHaveBeenCalledWith('hello');
  expect(logger.warn).not.toHaveBeenCalled();
  expect(appBackends.statuses().size).toBe(0);
});

it('keeps it stopped while held', async () => {
  await appBackends.hold('hello');
  expect(stop).toHaveBeenCalledWith('hello');
  appBackends.sync();
  expect(run).not.toHaveBeenCalled();
  appBackends.release('hello');
  expect(run).toHaveBeenCalledOnce();
});

const shownStatus = () => appBackends.statuses().get('hello');

it('keeps a backend stopped until the user starts it', async () => {
  await appBackends.stop('hello');
  appBackends.sync();
  expect(run).not.toHaveBeenCalled();
  expect(shownStatus()).toBe('stopped');

  appBackends.start('hello');
  expect(run).toHaveBeenCalledOnce();
  expect(shownStatus()).toBe('starting');
});

it('forgets that the user stopped it once its app is off', async () => {
  await appBackends.stop('hello');
  isEnabled = false;
  appBackends.sync();
  isEnabled = true;
  appBackends.sync();
  expect(run).toHaveBeenCalledOnce();
});

it('restarts a backend, but not while app.json is broken', () => {
  appBackends.restart('hello');
  expect(stop).toHaveBeenCalledOnce();
  expect(run).toHaveBeenCalledOnce();

  app = undefined;
  expect(() => {
    appBackends.restart('hello');
  }).toThrow('Check its app.json');
  expect(stop).toHaveBeenCalledOnce();
});

it('has a status only for an app that is on and has a backend', () => {
  status = 'running';
  expect(shownStatus()).toBe('running');
  status = undefined;
  isReviewed = false;
  expect(shownStatus()).toBe('needs-review');
  setBackend();
  expect(shownStatus()).toBeUndefined();
  setBackend({ entryPoint: 'server.js' });
  isEnabled = false;
  expect(shownStatus()).toBeUndefined();
});
