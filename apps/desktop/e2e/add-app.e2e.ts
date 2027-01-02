import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';

const PROMPT = 'Read AGENTS.md, then build this Offtab app: [describe your app]';

interface CopyingPage {
  readonly navigator: { readonly clipboard: object };
  copied?: string;
}

/** Keeps what's copied in the page, because the real clipboard belongs to whoever runs the tests. */
const catchCopies = (window: Page): Promise<void> =>
  window.evaluate(() => {
    const page = globalThis as unknown as CopyingPage;
    const writeText = (text: string): Promise<void> => {
      page.copied = text;
      return Promise.resolve();
    };
    Object.assign(page.navigator.clipboard, { writeText });
  });

const copiedIn = (window: Page): Promise<string | undefined> =>
  window.evaluate(() => (globalThis as unknown as CopyingPage).copied);

test('a new app works as it is, and comes with a prompt', async ({ window }) => {
  await catchCopies(window);
  const empty = window.getByRole('main').filter({ hasText: 'No apps yet' });
  await empty.getByRole('button', { name: 'Add app' }).last().click();
  const naming = window.getByRole('dialog', { name: 'Add app' });
  const create = naming.getByRole('button', { name: 'Create' });
  await expect(naming.getByLabel('Name')).toBeFocused();
  await expect(create).toBeDisabled();
  await window.keyboard.type('Rain check');
  await expect(naming).toContainText(`Created in ${join('~', 'offtab-apps', 'rain-check')}`);
  await window.keyboard.press('Enter');

  const ready = window.getByRole('dialog', { name: 'Rain check is ready' });
  await expect(ready).toContainText(join('~', 'offtab-apps', 'rain-check'));
  await ready.getByRole('button', { name: 'Copy prompt' }).click();
  await expect(ready.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await copiedIn(window)).toBe(PROMPT);
  await window.keyboard.press('Escape');
  await expect(ready).toBeHidden();

  // Nothing is installed or built first.
  const toggle = window.getByRole('switch', { name: 'Enable Rain check' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Rain check').click();
  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Rain check');
  // From Tailwind, so the stylesheet was built and loaded.
  await expect(main.locator('.px-7')).toHaveCSS('padding-left', '28px');
  await main.getByRole('button', { name: 'Say hello' }).click();
  await expect(main).toContainText('Hellos so far: 1');
});

test("a name that can't be used is explained", async ({ home, window }) => {
  await mkdir(join(home.dir, 'offtab-apps', 'notes'));
  await window.getByRole('button', { name: 'Add app' }).first().click();
  const dialog = window.getByRole('dialog', { name: 'Add app' });
  const create = dialog.getByRole('button', { name: 'Create' });

  await dialog.getByLabel('Name').fill('3D viewer');
  await expect(dialog).toContainText('Start the name with a letter from A to Z.');
  await expect(create).toBeDisabled();

  // Not an app, so only making it finds this out.
  await dialog.getByLabel('Name').fill('Notes');
  await create.click();
  await expect(dialog).toContainText('already has a folder called notes');
  await dialog.getByLabel('Name').fill('Notes 2');
  await create.click();
  await window.getByRole('button', { name: 'Done' }).click();

  await window.getByRole('button', { name: 'Add app' }).click();
  await dialog.getByLabel('Name').fill('notes 2');
  await expect(dialog).toContainText('You already have an app called notes-2.');
  await expect(create).toBeDisabled();
});

test('an example is added, and runs once the user turns it on', async ({ home, window }) => {
  const apps = join(home.dir, 'offtab-apps');
  await window.getByRole('button', { name: 'Try an example' }).click();
  const examples = window.getByRole('dialog', { name: 'Examples' });
  await expect(examples.getByRole('listitem').getByRole('heading')).toHaveText([
    'Umbrella',
    'Sports News',
    'Merge Ready',
    'Focus Timer',
    'Corkboard',
  ]);
  expect(await readdir(apps)).toEqual([]);

  await examples.getByRole('button', { name: 'Add Focus Timer' }).focus();
  await window.keyboard.press('Enter');
  const added = examples.getByRole('button', { name: 'Added Focus Timer' });
  await expect(added).toBeFocused();
  await window.keyboard.press('Enter');
  await expect(examples.getByRole('alert')).toBeHidden();
  await examples.getByRole('button', { name: 'Add Umbrella' }).click();
  await expect(examples.getByRole('button', { name: 'Added Umbrella' })).toBeVisible();
  expect((await readdir(apps)).toSorted()).toEqual(['focus-timer', 'umbrella']);
  await window.keyboard.press('Escape');
  await expect(examples).toBeHidden();

  const toggle = window.getByRole('switch', { name: 'Enable Focus Timer' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Focus Timer').click();
  await expect(window.getByRole('timer')).toHaveText('25:00', { timeout: 15_000 });
});

test("an example that can't be added is explained", async ({ home, window }) => {
  await mkdir(join(home.dir, 'offtab-apps', 'corkboard'));
  await window.getByRole('button', { name: 'Add app' }).first().click();
  const naming = window.getByRole('dialog', { name: 'Add app' });
  await naming.getByRole('button', { name: 'Try an example' }).click();
  const examples = window.getByRole('dialog', { name: 'Examples' });
  await examples.getByRole('button', { name: 'Add Corkboard' }).click();
  await expect(examples.getByRole('alert')).toContainText('already has a folder called corkboard');
  await examples.getByRole('button', { name: 'Done' }).click();
  await expect(examples).toBeHidden();
  await expect(naming).toBeHidden();
});
