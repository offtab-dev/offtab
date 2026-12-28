import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

/** Adds an app that runs `script` from `apps`. Returns its script's path. */
const addApp = async (home: TestHome, script: string, pages: object[]): Promise<string> => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(join(folder, 'ui'), { recursive: true });
  const entry = join(folder, 'ui', 'index.js');
  await copyFile(join(TEST_APPS_DIR, script), entry);
  const manifest = {
    name: 'hello',
    version: '1.0.0',
    displayName: 'Hello',
    description: 'Says hello.',
    ui: { entry: 'ui/index.js', pages },
  };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  return entry;
};

const open = async (window: Page): Promise<void> => {
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Hello').click();
};

test('a plain app moves between its pages and unmounts cleanly', async ({ home, window }) => {
  await addApp(home, 'two-pages.js', [
    { route: '/', label: 'Start' },
    { route: '/more', label: 'Details', mountFunction: 'showMore' },
  ]);
  await open(window);
  const main = window.getByRole('main');
  const mounted = () => window.evaluate(() => (globalThis as { mounted?: number }).mounted);
  await main.getByRole('button', { name: 'Home from Hello 1.0.0' }).click();

  await expect(main.getByRole('button')).toHaveText('More from Hello 1.0.0');
  await expect(window).toHaveURL(/#\/apps\/hello\/more$/);
  await expect(window.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(
    'Apps/Hello/Details',
  );
  expect(await mounted()).toBe(1);
  const links = window.getByRole('navigation', { name: 'Main' }).getByRole('link');
  await expect(links).toHaveText(['Hello', 'Manage apps', 'Settings']);

  await sidebarLink(window, 'Hello').click();
  await expect(main.getByRole('button')).toHaveText('Home from Hello 1.0.0');
  expect(await mounted()).toBe(1);

  await sidebarLink(window, 'Settings').click();
  await expect.poll(mounted).toBe(0);
});

test('an app that throws shows an error card, and works once fixed', async ({ home, window }) => {
  const entry = await addApp(home, 'throws-in-render.js', [{ route: '/', label: 'Home' }]);
  await open(window);
  const card = window.getByRole('alert');
  await expect(card).toContainText('Hello stopped working');
  await expect(card).toContainText('Out of milk');

  await sidebarLink(window, 'Settings').click();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await sidebarLink(window, 'Hello').click();

  await writeFile(entry, 'this is not JavaScript');
  await card.getByRole('button', { name: 'Try again' }).click();
  await expect(card).toContainText('Unexpected identifier');

  await copyFile(join(TEST_APPS_DIR, 'throws-in-mount.js'), entry);
  await card.getByRole('button', { name: 'Try again' }).click();
  await expect(card).toContainText('No bread');

  await copyFile(join(TEST_APPS_DIR, 'all-good.js'), entry);
  await card.getByRole('button', { name: 'Try again' }).click();
  await expect(window.getByRole('main')).toHaveText('All good');
});
