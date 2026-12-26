import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRunning, readStarted } from '../../e2e/backends/started';
import { createBackendKeeper } from './backend-keeper';
import type { BackendKeeper } from './backend-keeper';

const TEST_BACKENDS = join(import.meta.dirname, '../../e2e/backends');
const WAIT = { timeout: 15_000, interval: 50 };

vi.setConfig({ testTimeout: 30_000 });

// Closing the keeper ends its input, which is all it sees when Offtab dies.
describe.skipIf(process.platform === 'win32')('the backend keeper', () => {
  let folder: string;
  let keeper: BackendKeeper;
  const started: number[] = [];
  const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "offtab-keeper's-"));
    keeper = await createBackendKeeper(logger, folder);
  });

  afterEach(async () => {
    keeper.close();
    for (const pid of started.splice(0).filter(isRunning)) process.kill(pid, 'SIGKILL');
    await rm(folder, { recursive: true, force: true });
  });

  /** Starts a backend in its own group. Gives its process and its helper's. */
  const startBackend = async () => {
    await rm(join(folder, 'started.json'), { force: true });
    const env = { ...process.env, PORT: '0', OFFTAB_DATA_DIR: folder };
    spawn(process.execPath, [join(TEST_BACKENDS, 'server.ts')], {
      detached: true,
      env,
      stdio: 'ignore',
    });
    const { pids } = await vi.waitFor(() => readStarted(folder), WAIT);
    started.push(...pids);
    return pids;
  };

  const waitUntilGone = (pids: readonly number[]) =>
    vi.waitFor(() => {
      expect(pids.filter(isRunning)).toEqual([]);
    }, WAIT);

  it('stops what is still watched, and nothing else', async () => {
    const left = await startBackend();
    const finished = await startBackend();
    keeper.watch(left[0]);
    keeper.watch(finished[0])();
    keeper.close();
    await waitUntilGone(left);
    expect(finished.filter(isRunning)).toEqual(finished);
  });

  it("stops a dead backend's helper", async () => {
    const [backend, helper] = await startBackend();
    keeper.watch(backend);
    process.kill(backend, 'SIGKILL');
    await waitUntilGone([backend]);
    expect(isRunning(helper)).toBe(true);
    keeper.close();
    await waitUntilGone([helper]);
  });

  it("kills a backend that won't stop", async () => {
    const child = spawn(process.execPath, [join(TEST_BACKENDS, 'ignores-sigterm.ts')], {
      detached: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const { pid = 0 } = child;
    started.push(pid);
    await once(child.stdout, 'data');
    keeper.watch(pid);
    keeper.close();
    await waitUntilGone([pid]);
  });
});
