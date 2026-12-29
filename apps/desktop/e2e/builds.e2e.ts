import { cp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, quit, test } from './fixtures';
import { sidebarLink } from './links';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const WORKSHOP = join(TEST_APPS_DIR, 'workshop');

const folderIn = (home: TestHome): string => join(home.dir, 'offtab-apps', 'workshop');

/** Adds the app's source, with nothing built, and turns it on. */
const turnOn = async (home: TestHome, window: Page): Promise<void> => {
  await cp(WORKSHOP, folderIn(home), { recursive: true });
  await cp(join(WORKSHOP, 'packages'), join(folderIn(home), 'node_modules'), { recursive: true });
  await window.getByRole('switch', { name: 'Enable Workshop' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Workshop').click();
};

const changeTitle = (home: TestHome, code: string): Promise<void> =>
  writeFile(join(folderIn(home), 'src/ui/title.ts'), code);

const headingOf = (window: Page) => window.getByRole('main').getByRole('heading', { level: 1 });

test('Offtab builds an app when it is turned on and restarted', async ({ home, window }) => {
  await turnOn(home, window);
  await expect(headingOf(window)).toHaveText('Workshop');
  // From a package that was written before ES modules, with Offtab's own React.
  await expect(window.getByRole('main')).toContainText('Clicks: 7');

  await changeTitle(home, "export const TITLE = 'Edited';\n");
  await window.getByRole('button', { name: 'Restart' }).click();
  await expect(headingOf(window)).toHaveText('Edited');

  await changeTitle(home, "export const TITLE = 'Broken';\nexport const = 1;\n");
  await window.getByRole('button', { name: 'Restart' }).click();
  const dialog = window.getByRole('dialog');
  await expect(dialog).toContainText('src/ui/title.ts, line 2: Expected identifier');
  await window.keyboard.press('Escape');
  await expect(headingOf(window)).toHaveText('Edited');
});

test('an app that fails to build stays off', async ({ home, window }) => {
  await cp(WORKSHOP, folderIn(home), { recursive: true });
  await window.getByRole('switch', { name: 'Enable Workshop' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  // Its package isn't installed.
  await expect(window.getByRole('dialog')).toContainText('Could not resolve "old-clicks');
  await window.keyboard.press('Escape');
  await expect(window.getByRole('switch', { name: 'Enable Workshop' })).not.toBeChecked();
});

test('Offtab builds edits made while it was closed', async ({ home, launchApp }) => {
  const app = await launchApp();
  await turnOn(home, await app.firstWindow());
  await quit(app);
  await changeTitle(home, "export const TITLE = 'Edited';\n");

  const window = await (await launchApp()).firstWindow();
  await sidebarLink(window, 'Workshop').click();
  await expect(headingOf(window)).toHaveText('Edited');
  const log = await readFile(join(home.dir, '.offtab/logs/apps/workshop.log'), 'utf8');
  expect(log.match(/build: done/g)).toHaveLength(2);
});
