import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { listeningPortsOf } from './listening-sockets';
import { APP_DIR, createTestHome } from './test-home';

const STARTUP_SETTLE_MS = 3000;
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

// Launched without Playwright, which adds debugging ports of its own.
test('the production build listens on no TCP port', async () => {
  const home = await createTestHome();
  const child = spawn(electronPath, [APP_DIR, home.userDataArg], { env: home.env });
  try {
    await expect
      .poll(() => access(join(home.dir, '.offtab', 'state.json')).then(() => true))
      .toBe(true);
    await new Promise((resolve) => setTimeout(resolve, STARTUP_SETTLE_MS));
    expect(child.exitCode).toBeNull();

    expect(await listeningPortsOf(child.pid ?? -1)).toEqual([]);
  } finally {
    const exited = new Promise((resolve) => child.once('exit', resolve));
    if (child.exitCode === null) child.kill();
    await exited;
    await home.remove();
  }
});
