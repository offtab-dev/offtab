import { copyFile, cp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const MANIFEST = {
  name: 'draft',
  version: '1.0.0',
  displayName: 'Draft',
  description: 'Shows a draft.',
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Draft' }] },
};
/** Its page and its backend both show the text in `text.js`. */
const WITH_BACKEND = { ...MANIFEST, backend: { entryPoint: 'ui/server.js' } };
const FIRST = join(TEST_APPS_DIR, 'live');
const LATER = join(FIRST, 'later');
const READY = { timeout: 15_000 };

/** Adds the app, turns it on and opens it. Returns its folder. */
const openApp = async (home: TestHome, window: Page, manifest: object): Promise<string> => {
  const folder = join(home.dir, 'offtab-apps', 'draft');
  await cp(FIRST, join(folder, 'ui'), { recursive: true });
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  await window.getByRole('switch', { name: 'Enable Draft' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Draft').click();
  await expect(headingOf(window)).toHaveText('First draft');
  return folder;
};

const headingOf = (window: Page) => window.getByRole('main').getByRole('heading', { level: 1 });

const restartButton = (window: Page) => window.getByRole('button', { name: 'Restart' });

const askBackend = (window: Page): Promise<string> =>
  window.evaluate(async () => (await fetch('offtab://apps/draft/api/text')).text());

test('Restart in the title bar shows changes to the page and the backend', async ({
  home,
  window,
}) => {
  await expect(restartButton(window)).toBeHidden();
  const folder = await openApp(home, window, WITH_BACKEND);
  const heading = headingOf(window);
  await expect(heading).toHaveCSS('text-indent', '5px');
  // Asked once, as Offtab waits for a backend that's starting.
  expect(await askBackend(window)).toBe('First draft');

  for (const file of ['text.js', 'style.css']) {
    await copyFile(join(LATER, file), join(folder, 'ui', file));
  }
  await restartButton(window).click();
  await expect(heading).toHaveText('Second draft');
  expect(await askBackend(window)).toBe('Second draft');
  await expect(heading).toHaveCSS('outline-offset', '9px');
  await expect(heading).toHaveCSS('text-indent', '0px');
  await expect(window).toHaveURL(/#\/apps\/draft$/);

  await writeFile(join(folder, 'ui', 'text.js'), 'this is not JavaScript');
  await restartButton(window).click();
  await expect(window.getByRole('alert')).toContainText('Draft stopped working');
  await copyFile(join(FIRST, 'text.js'), join(folder, 'ui', 'text.js'));
  await restartButton(window).click();
  await expect(heading).toHaveText('First draft');
});

test('Restart in Manage apps stays there, and the page then starts afresh', async ({
  home,
  window,
}) => {
  const folder = await openApp(home, window, MANIFEST);
  await openDetails(window, 'Draft');
  await sidebarLink(window, 'Draft').click();
  await expect(headingOf(window)).toHaveAttribute('title', 'Opened 2');

  await openDetails(window, 'Draft');
  const main = window.getByRole('main');
  await main.getByRole('button', { name: 'Restart' }).click();
  await expect(main.locator('pre')).toContainText('app: restarted');
  await expect(window).toHaveURL(/#\/manage\/draft$/);
  await sidebarLink(window, 'Draft').click();
  await expect(headingOf(window)).toHaveAttribute('title', 'Opened 1');

  // Opening the page is enough for a change to its files.
  await copyFile(join(LATER, 'text.js'), join(folder, 'ui', 'text.js'));
  await openDetails(window, 'Draft');
  await sidebarLink(window, 'Draft').click();
  await expect(headingOf(window)).toHaveText('Second draft');
});

test('Restart leaves the app running while its app.json is broken', async ({ home, window }) => {
  const folder = await openApp(home, window, WITH_BACKEND);
  await expect.poll(() => askBackend(window), READY).toBe('First draft');
  await copyFile(join(LATER, 'text.js'), join(folder, 'ui', 'text.js'));
  await writeFile(join(folder, 'app.json'), '{');

  await restartButton(window).click();
  const dialog = window.getByRole('dialog');
  await expect(dialog).toContainText('Check its app.json');
  await window.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(headingOf(window)).toHaveText('First draft');
  expect(await askBackend(window)).toBe('First draft');
});
