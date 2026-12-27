import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { ElectronApplication, Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { popupTitles, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

const EXAMPLES_DIR = join(APP_DIR, '../../examples');

const folderFor = (home: TestHome, name: string): string => join(home.dir, 'offtab-apps', name);

/** The examples without a backend do the same, so they can be compared. */
const useExample = async (
  app: ElectronApplication,
  window: Page,
  displayName: string,
): Promise<void> => {
  await recordPopups(app);
  await window.getByRole('switch', { name: `Enable ${displayName}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const row = sidebarLink(window, displayName);
  await row.click();

  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(displayName);
  await expect(main).toContainText('Offtab is using its dark theme.');
  const button = main.getByRole('button', { name: 'Say hello' });
  await expect(button).toHaveCSS('background-color', 'rgb(245, 158, 11)');
  await button.click();
  await expect(main).toContainText('Hellos so far: 1');
  await expect(row).toHaveText(`${displayName}1`);

  await main.getByRole('button', { name: 'Notify me' }).click();
  await expect.poll(() => popupTitles(app)).toEqual([`${displayName}: Hello`]);
  const bell = window.getByRole('button', { name: 'Notifications' });
  await bell.click();
  const panel = window.getByRole('dialog', { name: 'Notifications' });
  const group = panel.getByRole('region', { name: displayName });
  await expect(group.getByRole('listitem')).toContainText(['Hellos so far: 1']);
  await window.keyboard.press('Escape');
  await window.emulateMedia({ colorScheme: 'light' });
  await expect(main).toContainText('Offtab is using its light theme.');
  await expect(main).toContainText('Hellos so far: 1');

  await sidebarLink(window, 'Manage apps').click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
};

test('hello-react works', async ({ app, home, window }) => {
  const source = join(EXAMPLES_DIR, 'hello-react');
  const folder = folderFor(home, 'hello-react');
  await mkdir(folder);
  // Built here with its own config, so the test never uses an old build.
  await build({ root: source, logLevel: 'silent', build: { outDir: join(folder, 'ui') } });
  await copyFile(join(source, 'app.json'), join(folder, 'app.json'));
  await useExample(app, window, 'Hello React');

  await openDetails(window, 'Hello React');
  await window.getByRole('link', { name: "Open Hello React's settings" }).click();
  const main = window.getByRole('main');
  await main.getByLabel('Greeting').selectOption('Hi');
  await main.getByLabel('Your name').fill('Zoë');
  await main.getByRole('switch', { name: 'Show the count' }).click();
  const row = sidebarLink(window, 'Hello React');
  await row.click();
  await main.getByRole('button', { name: 'Say hello' }).click();
  await main.getByRole('button', { name: 'Notify me' }).click();
  await expect.poll(() => popupTitles(app)).toContain('Hello React: Hi, Zoë');
});

test('hello-vanilla works, and takes its styles with it', async ({ app, home, window }) => {
  const folder = folderFor(home, 'hello-vanilla');
  await cp(join(EXAMPLES_DIR, 'hello-vanilla'), folder, { recursive: true });
  await useExample(app, window, 'Hello Vanilla');
  await expect(window.locator('link[href*="/hello-vanilla/"]')).toHaveCount(0);
});

/** The port each time the backend was ready, oldest first. */
const readPorts = async (home: TestHome, name: string): Promise<string[]> => {
  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', `${name}.log`), 'utf8');
  return [...log.matchAll(/ready on port (\d+)/g)].map(([, port = '']) => port);
};

for (const [name, displayName] of [
  ['hello-node', 'Hello Node'],
  ['hello-python', 'Hello Python'],
] as const) {
  test(`${name} works, and only answers Offtab`, async ({ app, home, window }) => {
    await recordPopups(app);
    await cp(join(EXAMPLES_DIR, name), folderFor(home, name), { recursive: true });
    await window.getByRole('switch', { name: `Enable ${displayName}` }).click();
    await window.getByRole('button', { name: 'Turn on' }).click();
    const running = window.getByRole('listitem').getByTitle('Backend running');
    await expect(running).toBeVisible({ timeout: 15_000 });

    const main = window.getByRole('main');
    await sidebarLink(window, displayName).click();
    await expect(main).toContainText('Hellos so far: 0');
    await main.getByRole('button', { name: 'Say hello' }).click();
    await expect(main).toContainText('Hellos so far: 1');

    await expect.poll(() => popupTitles(app)).toEqual([`${displayName}: Hello`]);
    // Set by the backend, so the window hears about it within a second.
    await expect(sidebarLink(window, displayName)).toContainText(`${displayName}1`);

    const [port = ''] = await readPorts(home, name);
    const url = `http://127.0.0.1:${port}`;
    expect((await fetch(`${url}/health`)).status).toBe(200);
    expect((await fetch(`${url}/api/hellos`)).status).toBe(401);
    expect((await fetch(`${url}/api/hellos`, { method: 'POST' })).status).toBe(401);

    // The count is still there after a restart, and the refused request didn't add to it.
    await openDetails(window, displayName);
    await main.getByRole('button', { name: 'Restart' }).click();
    const starts = async () => (await readPorts(home, name)).length;
    await expect.poll(starts, { timeout: 15_000 }).toBe(2);
    await sidebarLink(window, displayName).click();
    await expect(main).toContainText('Hellos so far: 1');
  });
}

test("matchday's backend sends alerts, and only answers Offtab", async ({ app, home, window }) => {
  await recordPopups(app);
  const dataFolder = join(home.dir, '.offtab', 'data', 'matchday');
  await mkdir(dataFolder, { recursive: true });
  // The other source needs the internet.
  await writeFile(join(dataFolder, 'config.json'), JSON.stringify({ source: 'demo' }));
  await cp(join(EXAMPLES_DIR, 'matchday'), folderFor(home, 'matchday'), {
    recursive: true,
    filter: (path) => basename(path) !== 'node_modules',
  });
  await window.getByRole('switch', { name: 'Enable Matchday' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const running = window.getByRole('listitem').getByTitle('Backend running');
  await expect(running).toBeVisible({ timeout: 15_000 });

  // The demo kicks off a minute after it starts.
  await expect.poll(() => popupTitles(app)).toEqual(['Matchday: Starting soon']);

  const ask = (path: string) =>
    window.evaluate(async (url) => {
      const response = await fetch(url);
      return await response.json();
    }, `offtab://apps/matchday${path}`);
  expect(await ask('/api/status')).toEqual({ source: 'demo', gameweek: 15 });
  expect(await ask('/api/teams')).toMatchObject([{ name: 'Everton' }, { name: 'Liverpool' }]);
  expect(await ask('/api/fixtures?gameweek=15')).toMatchObject([
    { home: { name: 'Everton' }, away: { name: 'Liverpool' } },
  ]);

  const [port = ''] = await readPorts(home, 'matchday');
  const url = `http://127.0.0.1:${port}`;
  expect((await fetch(`${url}/health`)).status).toBe(200);
  expect((await fetch(`${url}/api/teams`)).status).toBe(401);
});
