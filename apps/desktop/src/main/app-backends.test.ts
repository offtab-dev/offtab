import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { beforeEach, expect, it, vi } from 'vitest';
import type { AppSummary } from '../shared/app-summary';
import { createAppBackends } from './app-backends';
import type { AppBackends } from './app-backends';
import type { UsableApp } from './app-catalogue';
import type { Backends } from './backends';
import type { InstalledApp } from './installed-apps';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

let isListed: boolean;
let isEnabled: boolean;
let isReviewed: boolean;
let app: UsableApp | undefined;
let running: string[];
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
  running = [];
  run = vi.fn();
  stop = vi.fn(() => Promise.resolve());
  setBackend({ entryPoint: 'server.js' });
  appBackends = createAppBackends({
    backends: { names: () => running, run, stop },
    catalogue: {
      find: () => app,
      list: () => (isListed ? [{ name: 'hello', isEnabled } as AppSummary] : []),
    },
    installedApps: {
      getAll: () => {
        const approved = { permissions: { backend: isReviewed }, hooks: {} };
        const saved = { isEnabled, folder: 'hello', lastSeenVersion: '1.0.0', isDevMode: false };
        return new Map<string, InstalledApp>([['hello', { ...saved, approved }]]);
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

it('keeps it stopped while held', async () => {
  await appBackends.hold('hello');
  expect(stop).toHaveBeenCalledWith('hello');
  appBackends.sync();
  expect(run).not.toHaveBeenCalled();
  appBackends.release('hello');
  expect(run).toHaveBeenCalledOnce();
});
