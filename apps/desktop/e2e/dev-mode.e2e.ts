import { copyFile, cp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, quit, test } from './fixtures';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const MANIFEST = {
  name: 'draft',
  version: '1.0.0',
  displayName: 'Draft',
  description: 'Shows a draft.',
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Draft' }] },
};
const FIRST = join(TEST_APPS_DIR, 'live');
const LATER = join(FIRST, 'later');
/** About two seconds, with room for a slow CI machine. */
const SOON = { timeout: 3000 };

/** Adds the app, turns it on and opens it. Returns its `ui` folder. */
const openApp = async (home: TestHome, window: Page): Promise<string> => {
  const folder = join(home.dir, 'offtab-apps', 'draft');
  await cp(FIRST, join(folder, 'ui'), { recursive: true });
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  await window.getByRole('switch', { name: 'Enable Draft' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await window.getByRole('link', { name: 'Draft' }).click();
  return join(folder, 'ui');
};

const openMenu = async (window: Page) => {
  await window.getByRole('link', { name: 'Draft' }).click({ button: 'right' });
  return window.getByRole('menuitemcheckbox', { name: 'Dev mode' });
};

const headingOf = (window: Page) => window.getByRole('main').getByRole('heading', { level: 1 });

test('dev mode shows saved files at once, and stays on after a restart', async ({
  home,
  launchApp,
}) => {
  const app = await launchApp();
  const window = await app.firstWindow();
  const ui = await openApp(home, window);
  const heading = headingOf(window);
  await expect(heading).toHaveText('First draft');
  await expect(heading).toHaveCSS('text-indent', '5px');

  const item = await openMenu(window);
  await expect(item).not.toBeChecked();
  await item.click();
  await copyFile(join(LATER, 'text.js'), join(ui, 'text.js'));
  await expect(heading).toHaveText('Second draft', SOON);
  await copyFile(join(LATER, 'style.css'), join(ui, 'style.css'));
  await expect(heading).toHaveCSS('outline-offset', '9px', SOON);
  await expect(heading).toHaveCSS('text-indent', '0px');

  await writeFile(join(ui, 'text.js'), 'this is not JavaScript');
  await expect(window.getByRole('alert')).toContainText('Draft stopped working', SOON);
  await copyFile(join(FIRST, 'text.js'), join(ui, 'text.js'));
  await expect(heading).toHaveText('First draft', SOON);
  await quit(app);

  const reopened = await (await launchApp()).firstWindow();
  await reopened.getByRole('link', { name: 'Draft' }).click();
  await expect(headingOf(reopened)).toHaveText('First draft');
  await expect(await openMenu(reopened)).toBeChecked();
  await reopened.keyboard.press('Escape');
  await copyFile(join(LATER, 'text.js'), join(ui, 'text.js'));
  await expect(headingOf(reopened)).toHaveText('Second draft', SOON);
});

test('without dev mode, opening the page again shows saved files', async ({ home, window }) => {
  const ui = await openApp(home, window);
  await expect(headingOf(window)).toHaveText('First draft');
  await copyFile(join(LATER, 'text.js'), join(ui, 'text.js'));
  await window.getByRole('link', { name: 'Manage apps' }).click();
  await expect(headingOf(window)).toHaveText('Manage apps');
  await window.getByRole('link', { name: 'Draft' }).click();
  await expect(headingOf(window)).toHaveText('Second draft');
});
