import { cp, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isRunning, readStarted } from '../../e2e/backends/started';
import { answerApiRequest } from './app-api';
import { appLogFile, createAppLogs } from './app-log';
import { retryDelaySeconds } from './backend';
import { backendTypeOf } from './backend-command';
import type { BackendConnection } from './backend-process';
import { createBackendKeeper } from './backend-keeper';
import { createBackends } from './backends';
import type { Backends } from './backends';
import { writeClientFiles } from './client-files';
import { builtInNode } from './computer-node';
import { findPython } from './machine-python';
import { createSandbox } from './sandbox';

const isWindows = process.platform === 'win32';
const TEST_BACKENDS = join(import.meta.dirname, '../../e2e/backends');
const WAIT = { timeout: 25_000, interval: 50 };

// Starting Python and stopping process trees can be slow on a CI runner.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 30_000 });

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
let folder: string;
let dataFolder: string;
let backends: Backends;

beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), "offtab-backend's-")));
  dataFolder = join(folder, 'data', 'hello');
  await cp(TEST_BACKENDS, join(folder, 'app'), { recursive: true });
  backends = createBackends({
    findPython: async () => ({ path: (await findPython()).path, env: {} }),
    openLog: createAppLogs(join(folder, 'logs')),
    logFileOf: (name) => appLogFile(join(folder, 'logs'), name),
    dataRoot: join(folder, 'data'),
    nodeSetting: {
      getNode: () => Promise.resolve(builtInNode()),
      getProgramPath: () => Promise.resolve(process.env.PATH ?? ''),
    },
    clients: await writeClientFiles(join(folder, 'lib')),
    keeper: await createBackendKeeper(logger, join(folder, 'lib')),
    sandbox: createSandbox({
      hiddenPaths: { auto: [], strict: [] },
      getLevel: () => 'auto',
      logger,
    }),
    callServer: { admit: () => ({ env: {}, revoke: () => undefined }) },
  });
});

afterEach(async () => {
  await backends.stopAll();
  await rm(folder, { recursive: true, force: true, maxRetries: 5 });
});

const configFor = (backend: object) => {
  const details = { name: 'hello', version: '1.0.0', displayName: 'Hello', description: 'Hi.' };
  const manifest = manifestSchema.parse({ ...details, backend });
  if (!manifest.backend) throw new Error('No backend');
  return manifest.backend;
};

const run = (backend: object, version = '1.0.0'): void => {
  backends.run({ name: 'hello', path: join(folder, 'app'), config: configFor(backend) }, version);
};

const waitForConnection = (previous?: BackendConnection): Promise<BackendConnection> =>
  vi.waitFor(async () => {
    const connection = await backends.connectionTo('hello');
    if (connection && connection !== previous) return connection;
    throw new Error(`The backend isn't ready. Its log:\n${await readLog()}`);
  }, WAIT);

const readLog = () => readFile(join(folder, 'logs', 'hello.log'), 'utf8');

it.each([
  ['server.ts', 'node'],
  ['server.py', 'python'],
  ['serve.sh', 'exec'],
])('starts %s, and stops everything it started', async (entryPoint, type) => {
  if (isWindows && type === 'exec') return; // Windows can't run a shell script by itself.
  expect(backendTypeOf(configFor({ entryPoint }))).toBe(type);
  run({ entryPoint });
  const { port, secret } = await waitForConnection();
  const response = await fetch(`http://127.0.0.1:${String(port)}/anything`);
  expect(await response.text()).toBe('ok');

  const started = await readStarted(dataFolder);
  expect(started).toMatchObject({ folder: join(folder, 'app'), secretLength: secret.length });
  expect(await readLog()).toContain('hello is listening');
  expect(started.pids.filter(isRunning)).toHaveLength(2);

  await backends.stop('hello');
  expect(backends.names()).toEqual([]);
  await vi.waitFor(() => {
    expect(started.pids.filter(isRunning)).toEqual([]);
  }, WAIT);
});

it.each(['api.ts', 'api.py'])(
  '%s takes requests from Offtab, not straight to its port',
  async (entryPoint) => {
    run({ entryPoint });
    const { port } = await waitForConnection();
    const options = { method: 'POST', body: 'Goal' };
    const direct = await fetch(`http://127.0.0.1:${String(port)}/api/goals?team=8`, options);
    expect(direct.status).toBe(401);

    const request = new Request('offtab://apps/hello/api/goals?team=8', options);
    const deps = { findAppFolder: () => folder, connectionTo: backends.connectionTo };
    const answer = await answerApiRequest(request, deps);
    expect(await answer?.text()).toBe('POST /api/goals?team=8 Goal');
  },
);

it('starts a killed backend again, without leaving its helper behind', async () => {
  run({ entryPoint: 'server.ts' });
  const first = await waitForConnection();
  const { pids } = await readStarted(dataFolder);
  expect(backends.statusOf('hello')).toBe('running');
  process.kill(pids[0], 'SIGKILL');
  await vi.waitFor(() => {
    expect(backends.statusOf('hello')).toBe('failing');
  }, WAIT);

  const second = await waitForConnection(first);
  expect(backends.statusOf('hello')).toBe('running');
  expect(second.secret).not.toBe(first.secret);
  expect((await readStarted(dataFolder)).pids[0]).not.toBe(pids[0]);
  expect(await readLog()).toContain('starting again in 1s');
  // Windows forgets who started the helper once the backend has gone.
  if (!isWindows) expect(pids.filter(isRunning)).toEqual([]);
});

it('starts again when the app changes, but not otherwise', async () => {
  run({ entryPoint: 'server.ts' });
  const first = await waitForConnection();
  run({ entryPoint: 'server.ts' });
  expect(await backends.connectionTo('hello')).toBe(first);

  const { pids } = await readStarted(dataFolder);
  run({ entryPoint: 'server.ts' }, '1.1.0');
  await waitForConnection(first);
  expect(isRunning(pids[0])).toBe(false);
});

it('says why a backend fails, and keeps trying', async () => {
  await writeFile(join(folder, 'app', 'broken.js'), 'throw new Error("Out of milk")');
  run({ entryPoint: 'broken.js' });
  await vi.waitFor(async () => {
    expect(await readLog()).toMatch(/Out of milk[\s\S]*starting again in 1s[\s\S]*in 2s/);
  }, WAIT);
  expect(await backends.connectionTo('hello')).toBeUndefined();

  run({ entryPoint: 'gone.js' });
  await vi.waitFor(async () => {
    expect(await readLog()).toContain("There's no gone.js to run");
  }, WAIT);
});

it("doesn't take another program on the same port for the backend", async () => {
  const other = createServer((_request, response) => response.end('other'));
  await new Promise<void>((resolve) => other.listen(0, '127.0.0.1', resolve));
  const { port } = other.address() as AddressInfo;
  run({ entryPoint: 'server.ts', port });
  await vi.waitFor(async () => {
    expect(await readLog()).toContain(`Port ${String(port)} can't be used`);
  }, WAIT);
  expect(await backends.connectionTo('hello')).toBeUndefined();
  other.close();
});

it('holds a request while the backend starts, and after a restart', async () => {
  const deps = { findAppFolder: () => folder, connectionTo: backends.connectionTo };
  const ask = () => answerApiRequest(new Request('offtab://apps/hello/api/goals'), deps);
  run({ entryPoint: 'api.ts' });
  expect(await (await ask())?.text()).toBe('GET /api/goals ');
  const first = await backends.connectionTo('hello');

  void backends.stop('hello');
  run({ entryPoint: 'api.ts' });
  expect(await (await ask())?.text()).toBe('GET /api/goals ');
  expect((await backends.connectionTo('hello'))?.secret).not.toBe(first?.secret);
});

it('stops waiting for a backend that fails or is stopped', async () => {
  const startedAt = Date.now();
  await writeFile(join(folder, 'app', 'broken.js'), 'throw new Error("Out of milk")');
  run({ entryPoint: 'broken.js' });
  expect(await backends.connectionTo('hello')).toBeUndefined();
  expect(backends.statusOf('hello')).toBe('failing');

  run({ entryPoint: 'server.ts' });
  const connection = backends.connectionTo('hello');
  await backends.stop('hello');
  expect(await connection).toBeUndefined();
  // Well before the longest wait, which is 10 seconds.
  expect(Date.now() - startedAt).toBeLessThan(8000);
});

it('starts nothing after Offtab begins to quit', async () => {
  await backends.stopAll();
  run({ entryPoint: 'server.ts' });
  expect(backends.names()).toEqual([]);
});

it.each([
  [1, 1],
  [2, 2],
  [5, 16],
  [50, 300],
])('after %i failures, waits %i seconds', (failures, seconds) => {
  expect(retryDelaySeconds(failures)).toBe(seconds);
});
