import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AppSummary } from '../shared/app-summary';
import { handleAppCalls } from './app-call-handlers';
import type { UsableApp } from './app-catalogue';
import { startAppCallServer } from './app-call-server';
import type { AppCallServer } from './app-call-server';
import { appEnvironment } from './app-data';
import { createAppSecrets } from './app-secrets';
import { createAppStorage } from './app-storage';
import { createBadges } from './badges';
import type { Badges } from './badges';
import { writeClientFiles } from './client-files';
import type { ClientFiles } from './client-files';
import { IpcDispatcher } from './ipc-dispatcher';
import { findPython } from './machine-python';
import { DEFAULT_NOTIFICATION_LIMITS } from '../shared/notification-limits';
import { loadNotifications } from './notification-store';
import type { NotificationStore } from './notification-store';
import { createNotifier } from './notifier';

const TEST_BACKENDS = join(import.meta.dirname, '../../e2e/backends');
const INFO = { name: 'Offtab', version: '1.0.0', platform: 'linux' };
const APPS = ['hello', 'other'].map((name) => ({ name, isEnabled: true }) as AppSummary);
const SCHEMA = { properties: { team: { default: 'Everton' }, minutes: { type: 'integer' } } };
const APP = { manifest: { setup: { configSchema: SCHEMA } } } as unknown as UsableApp;
const catalogue = { list: () => APPS, find: () => APP };

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
let folder: string;
let clients: ClientFiles;
let server: AppCallServer;
let notifications: NotificationStore;
let badges: Badges;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-client-'));
  clients = await writeClientFiles(join(folder, 'lib'));
  server = await startAppCallServer(logger, folder);
  notifications = await loadNotifications(
    () => DEFAULT_NOTIFICATION_LIMITS,
    join(folder, 'notifications.json'),
  );
  badges = createBadges(catalogue);
  const notifier = createNotifier({
    catalogue,
    notifications,
    isDoNotDisturb: () => true,
    showPopup: vi.fn(),
    openPage: vi.fn(),
    openLink: vi.fn(),
    logger,
  });
  const dispatcher = new IpcDispatcher(() => undefined);
  dispatcher.handle('app.getInfo', () => INFO);
  const storage = createAppStorage({ catalogue, dataRoot: folder });
  const secrets = createAppSecrets({
    cipher: {
      encrypt: (text) => Promise.resolve({ encrypted: text, isWeak: false }),
      decrypt: (text) => Promise.resolve({ text, isOutdated: false }),
    },
    secretsRoot: join(folder, 'secrets'),
    onWeakSecret: vi.fn(),
  });
  handleAppCalls(dispatcher, { badges, notifications, notifier, secrets, storage });
  server.serve(dispatcher);
});

afterEach(async () => {
  server.close();
  await rm(folder, { recursive: true, force: true });
});

const nodeCommand = () => ({
  program: process.execPath,
  args: ['--import', clients.nodeRegisterUrl, join(TEST_BACKENDS, 'client-calls.ts')],
});
const pythonCommand = async () => ({
  program: (await findPython()).path,
  args: [join(TEST_BACKENDS, 'client_calls.py')],
});

it.each([
  ['Node', nodeCommand],
  ['Python', pythonCommand],
])('the %s client only reaches its own app', { timeout: 30_000 }, async (_, find) => {
  notifications.add({ app: 'other', title: 'Private', body: '', target: null });
  const { program, args } = await find();
  const appEnv = await appEnvironment('hello', folder);
  const env = { ...process.env, ...appEnv, ...server.admit('hello').env };
  const pythonEnv = { ...env, PYTHONPATH: clients.pythonFolder };
  const { stdout } = await promisify(execFile)(program, args, { env: pythonEnv });

  expect(JSON.parse(stdout)).toEqual({
    platforms: Array<string>(20).fill('linux'),
    sent: [
      ['Goal', 'Zoë 1-0', null, '/scores'],
      ['Report', 'Full time', 'https://example.com', null],
      ['Hello', '', null, null],
    ],
    read: [
      [false, false, false],
      [false, true, false],
      [true, true, true],
    ],
    configs: [{ team: 'Everton' }, { team: 'Everton', minutes: 5 }],
    data: [[{ text: 'Zoë' }, null], null],
    secrets: ['Zoë', null],
    codes: [
      'INVALID_TARGET',
      'INVALID_LINK',
      'INVALID_CONFIG',
      'OFFTAB_UNREACHABLE',
      'NOT_IN_OFFTAB',
      'NOT_IN_OFFTAB',
    ],
    dataDir: join(folder, 'hello'),
  });
  expect([...badges.getAll()]).toEqual([['hello', 'Live']]);
  const unread = notifications.getAll().filter(({ isRead }) => !isRead);
  expect(unread.map(({ app }) => app)).toEqual(['other']);
});
