import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { lstat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { listeningPortsOf } from './listening-sockets';
import { APP_DIR, createTestHome } from './test-home';

const STARTUP_SETTLE_MS = 3000;
const STOP_TIMEOUT_MS = 5000;
const STDERR_TAIL_CHARS = 4000;
const electronPath = createRequire(import.meta.url)('electron') as string;

test.skip(process.platform !== 'linux', 'Reads Linux socket tables');

test('the socket check finds a port this test opens', async () => {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : -1;

  expect(await listeningPortsOf(process.pid)).toContain(port);
  server.close();
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const hasExited = (child: ChildProcess): boolean =>
  child.exitCode !== null || child.signalCode !== null;

/** Stops the app if it's still running, and waits until it has exited. */
const stop = async (child: ChildProcess): Promise<void> => {
  if (hasExited(child)) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill();
  const forceKill = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS);
  await exited;
  clearTimeout(forceKill);
};

// Launched without Playwright, which adds debugging ports of its own.
test('the production build listens on no TCP port', async () => {
  const home = await createTestHome();
  // Read stderr so the app never blocks on a full pipe, and so a crash says why.
  const child = spawn(electronPath, [APP_DIR, home.userDataArg], {
    env: home.env,
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (chunk: Buffer) => {
    stderr = (stderr + chunk.toString()).slice(-STDERR_TAIL_CHARS);
  });
  const crashMessage = () => `Offtab exited early (code ${String(child.exitCode)}):\n${stderr}`;

  try {
    // Offtab takes its single-instance lock first thing at startup. The lock is a symlink to a
    // name that isn't a file, so check the link itself.
    await expect
      .poll(async () => {
        if (hasExited(child)) throw new Error(crashMessage());
        return lstat(join(home.dir, 'electron', 'SingletonLock')).then(
          () => true,
          () => false,
        );
      })
      .toBe(true);
    await sleep(STARTUP_SETTLE_MS);
    expect(hasExited(child), crashMessage()).toBe(false);

    expect(await listeningPortsOf(child.pid ?? -1)).toEqual([]);
  } finally {
    await stop(child);
    await home.remove();
  }
});
