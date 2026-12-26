import { copyFile, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDetails } from './links';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const BACKEND = join(import.meta.dirname, 'backends', 'api.ts');
const DETAILS = { name: 'hello', version: '1.0.0', displayName: 'Hello', description: 'Hi.' };
const UI = { entry: 'ui/index.js', pages: [{ route: '/', label: 'Home' }] };
const WITH_BACKEND = { ...DETAILS, backend: { entryPoint: 'api.ts' } };
const READY = { timeout: 15_000 };

const addApp = async (home: TestHome, manifest: object): Promise<string> => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await cp(join(TEST_APPS_DIR, 'shows-name.js'), join(folder, 'ui', 'index.js'));
  await copyFile(BACKEND, join(folder, 'api.ts'));
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  return folder;
};

const turnOn = async (window: Page): Promise<void> => {
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('dialog')).toBeHidden();
};

const post = (window: Page, path: string, body = '') =>
  window.evaluate(
    async ([url, text]) => (await fetch(url, { method: 'POST', body: text })).status,
    [`offtab://apps/hello/api/${path}`, body] as const,
  );

test("shows a backend's status and log, and controls it", async ({ home, window }) => {
  const folder = await addApp(home, { ...WITH_BACKEND, ui: UI });
  await turnOn(window);
  const sidebar = window.getByRole('navigation', { name: 'Main' });
  await expect(sidebar.getByTitle('Backend running')).toBeVisible(READY);

  await openDetails(window, 'Hello');
  await expect(window.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(
    'Apps/Manage apps/Hello',
  );
  const page = window.getByRole('main');
  const log = page.locator('pre');
  await expect(log).toContainText('ready on port');

  // Follows new lines, and keeps the last 1000.
  await post(window, 'print', Array.from({ length: 1500 }, (_, i) => `[${String(i)}]`).join('\n'));
  await expect(log).toContainText('[1499]');
  await expect(log).not.toContainText('[499]');

  // Holds still while scrolled up. It can only scroll up if it had followed to the end.
  const scrollUp = async (): Promise<void> => {
    await log.hover();
    await window.mouse.wheel(0, -500);
  };
  await scrollUp();
  const jump = page.getByRole('button', { name: 'Jump to latest' });
  await expect(jump).toBeVisible();
  await post(window, 'print', 'later');
  await jump.click();
  await expect(log).toContainText('later');
  await expect(jump).toBeHidden();
  await scrollUp();
  await jump.click();

  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText('Stopped', { exact: true })).toBeVisible(READY);
  expect(await post(window, 'print')).toBe(503);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Running', { exact: true })).toBeVisible(READY);

  await rm(join(folder, 'api.ts'));
  await post(window, 'crash');
  await expect(page.getByText('Failing', { exact: true })).toBeVisible(READY);
  await expect(sidebar.getByTitle('Backend failing')).toBeVisible();
  await expect(log).toContainText("There's no api.ts to run");
  await copyFile(BACKEND, join(folder, 'api.ts'));
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.getByText('Running', { exact: true })).toBeVisible(READY);
});

test('an app with no pages has its backend on its tile, and its logs in the palette', async ({
  home,
  window,
}) => {
  await addApp(home, DETAILS);
  await turnOn(window);
  await window.getByRole('button', { name: 'Search' }).click();
  await window.getByRole('combobox').fill('hello logs');
  await window.keyboard.press('Enter');
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Hello');
  await expect(window.getByRole('main')).toContainText('Nothing logged yet.');

  await addApp(home, WITH_BACKEND);
  await expect(window.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(window.getByRole('main')).toContainText('Turn the app off and on');

  const toggle = window.getByRole('switch', { name: 'Enable Hello' });
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await window.getByRole('dialog').getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByText('Running', { exact: true })).toBeVisible(READY);
  await window.getByRole('main').getByRole('link', { name: 'Manage apps' }).click();
  await expect(window.getByRole('listitem').getByTitle('Backend running')).toBeVisible();
});
