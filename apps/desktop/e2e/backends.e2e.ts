import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { isRunning, readStarted } from './backends/started';
import { expect, quit, test } from './fixtures';
import { openDetails } from './links';

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  backend: { entryPoint: 'server.ts' },
};

const freePort = async (): Promise<number> => {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, 'close');
  return port;
};

test("an app's backend starts, comes back after a crash, and stops with the app or Offtab", async ({
  home,
  launchApp,
}) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  const dataFolder = join(home.dir, '.offtab', 'data', 'hello');
  await mkdir(folder);
  await cp(join(import.meta.dirname, 'backends'), folder, { recursive: true });
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  /** Waits for a backend that isn't `oldPid`, and gives its processes. */
  const waitForStart = async (oldPid?: number) => {
    const readPid = async () => {
      if (!existsSync(join(dataFolder, 'started.json'))) return oldPid;
      return (await readStarted(dataFolder)).pids[0];
    };
    await expect.poll(readPid, { timeout: 15_000 }).not.toBe(oldPid);
    return (await readStarted(dataFolder)).pids;
  };

  const app = await launchApp();
  const window = await app.firstWindow();
  const toggle = window.getByRole('switch', { name: 'Enable Hello' });
  await toggle.click();
  await expect(window.getByRole('dialog')).toContainText('Run a program in the background');
  await window.getByRole('button', { name: 'Turn on' }).click();
  const first = await waitForStart();

  process.kill(first[0], 'SIGKILL');
  const second = await waitForStart(first[0]);
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect.poll(() => second.filter(isRunning)).toEqual([]);

  await toggle.click();
  const third = await waitForStart(second[0]);
  await rm(join(dataFolder, 'stopped.json'), { force: true });
  await quit(app);
  await expect.poll(() => third.filter(isRunning)).toEqual([]);
  // Windows has no way to ask a program to stop.
  if (process.platform !== 'win32') expect(existsSync(join(dataFolder, 'stopped.json'))).toBe(true);

  const reopened = await launchApp();
  const fourth = await waitForStart(third[0]);
  await quit(reopened);
  await expect.poll(() => fourth.filter(isRunning)).toEqual([]);
});

test('turning off its permission stops a backend, until it is turned back on', async ({
  home,
  window,
}) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  const dataFolder = join(home.dir, '.offtab', 'data', 'hello');
  await mkdir(folder);
  await cp(join(import.meta.dirname, 'backends'), folder, { recursive: true });
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await openDetails(window, 'Hello');
  const main = window.getByRole('main');
  const running = main.getByText('Running', { exact: true });
  await expect(running).toBeVisible({ timeout: 15_000 });
  const { pids } = await readStarted(dataFolder);

  const permission = main.getByRole('switch', { name: 'Run a program in the background' });
  await expect(permission).toBeChecked();
  await permission.click();
  await expect(permission).not.toBeChecked();
  await expect.poll(() => pids.filter(isRunning)).toEqual([]);
  await expect(main.getByText('Backend', { exact: true })).toBeHidden();

  const toggle = main.getByRole('switch', { name: 'Enable Hello' });
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await window.reload();
  await expect(permission).not.toBeChecked();
  await expect(main.getByText('Backend', { exact: true })).toBeHidden();

  await permission.click();
  await expect(running).toBeVisible({ timeout: 15_000 });
  expect((await readStarted(dataFolder)).pids[0]).not.toBe(pids[0]);
});

test("a crash of Offtab doesn't leave backends running", async ({ home, launchApp }) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  const dataFolder = join(home.dir, '.offtab', 'data', 'hello');
  await mkdir(folder);
  await cp(join(import.meta.dirname, 'backends', 'server.ts'), join(folder, 'server.ts'));
  const port = await freePort();
  const manifest = { ...MANIFEST, backend: { entryPoint: 'server.ts', port } };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  const running = (window: Page) => window.getByRole('listitem').getByTitle('Backend running');

  const app = await launchApp();
  const window = await app.firstWindow();
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(running(window)).toBeVisible({ timeout: 15_000 });
  const { pids } = await readStarted(dataFolder);

  // On Windows, `app.process()` is the shell that Playwright starts Offtab from.
  const offtabPid = await app.evaluate(() => process.pid);
  process.kill(offtabPid, 'SIGKILL');
  await expect.poll(() => isRunning(offtabPid)).toBe(false);
  // Windows stops the backend itself, but not what the backend started.
  const expected = process.platform === 'win32' ? pids.slice(0, 1) : pids;
  await expect.poll(() => expected.filter(isRunning), { timeout: 10_000 }).toEqual([]);
  // It was asked to stop, not killed, where there's a way to ask.
  if (process.platform !== 'win32') expect(existsSync(join(dataFolder, 'stopped.json'))).toBe(true);

  const reopened = await launchApp();
  await expect(running(await reopened.firstWindow())).toBeVisible({ timeout: 15_000 });
  expect((await readStarted(dataFolder)).pids[0]).not.toBe(pids[0]);
});

interface SentOptions {
  readonly method?: string;
  readonly headers?: Record<string, string>;
  readonly body?: string;
}

test("an app's page can call its backend", async ({ home, launchApp }) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(folder);
  await cp(join(import.meta.dirname, 'backends', 'api.ts'), join(folder, 'api.ts'));
  const manifest = { ...MANIFEST, backend: { entryPoint: 'api.ts' } };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  const app = await launchApp();
  const window = await app.firstWindow();
  // Apps' pages run in Offtab's own page, so this is how their requests are sent.
  const send = (path: string, options: SentOptions = {}) =>
    window.evaluate(
      async ([url, init]) => {
        const response = await fetch(url, init);
        return { status: response.status, text: await response.text() };
      },
      [`offtab://apps/hello/api/${path}`, options] as const,
    );
  const waitUntilReady = () =>
    expect.poll(async () => (await send('ping')).status, { timeout: 15_000 }).toBe(200);

  expect((await send('ping')).status).toBe(404);
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await waitUntilReady();

  const headers = { 'Content-Type': 'application/json' };
  const goal = { method: 'PUT', headers, body: '{"by":"Zoë"}' };
  expect(await send('goals%20for/8?name=a%2Fb', goal)).toEqual({
    status: 200,
    text: 'PUT /api/goals%20for/8?name=a%2Fb {"by":"Zoë"}',
  });
  const first = await window.evaluate(async () => {
    const response = await fetch('offtab://apps/hello/api/live');
    const reader = response.body?.getReader();
    const chunk: { readonly value?: Uint8Array<ArrayBuffer> } | undefined = await reader?.read();
    await reader?.cancel();
    return new TextDecoder().decode(chunk?.value);
  });
  expect(first).toBe('first');

  const crash = await send('crash');
  expect(crash.status).toBe(503);
  expect(crash.text).toContain('BACKEND_UNAVAILABLE');
  await waitUntilReady();
});

test("an app's backend and hooks can call Offtab, but not control it", async ({ home, window }) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(folder);
  await cp(join(import.meta.dirname, 'backends', 'calls-offtab.ts'), join(folder, 'server.ts'));
  await cp(join(import.meta.dirname, 'backends', 'ask-offtab.ts'), join(folder, 'ask-offtab.ts'));
  // The app doesn't turn on if this fails.
  const manifest = { ...MANIFEST, setup: { onInstall: 'node ask-offtab.ts' } };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('listitem').getByTitle('Backend running')).toBeVisible({
    timeout: 15_000,
  });

  const callThroughBackend = (method: string): Promise<unknown> =>
    window.evaluate(async (url) => (await fetch(url)).json(), `offtab://apps/hello/api/${method}`);
  expect(await callThroughBackend('app.getInfo')).toMatchObject({
    id: 1,
    result: { platform: process.platform },
  });
  expect(await callThroughBackend('client')).toMatchObject({ platform: process.platform });
  expect(await callThroughBackend('apps.list')).toMatchObject({
    id: 1,
    error: { code: 'FORBIDDEN_CHANNEL' },
  });
});
