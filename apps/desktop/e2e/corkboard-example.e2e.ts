import { cp, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, quit, test } from './fixtures';
import { sidebarLink } from './links';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

const SOURCE = join(APP_DIR, '../../examples/corkboard');
const NOT_COPIED = ['node_modules', 'ui'];
const FRAME = 'rgb(122, 78, 42)';
const PINK = 'rgb(255, 184, 203)';
const BLUE = 'rgb(174, 217, 255)';
const YELLOW = 'rgb(255, 230, 128)';

const turnOnCorkboard = async (home: TestHome, window: Page): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'corkboard');
  await cp(SOURCE, folder, {
    recursive: true,
    filter: (path) => path === SOURCE || !NOT_COPIED.includes(basename(path)),
  });
  // Built here with its own config, so the test never uses an old build.
  await build({ root: SOURCE, logLevel: 'silent', build: { outDir: join(folder, 'ui') } });
  await window.getByRole('switch', { name: 'Enable Corkboard' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Corkboard').click();
  await expect(window.getByRole('button', { name: 'New note' })).toBeVisible();
};

/** Where a note is on the board, without its tilt. */
const readPlace = (window: Page, text: string) =>
  window
    .getByRole('article')
    .filter({ hasText: text })
    .evaluate((note) => {
      const { offsetLeft, offsetTop } = note as unknown as Record<string, number>;
      return { x: offsetLeft ?? 0, y: offsetTop ?? 0 };
    });

test('corkboard works from the keyboard, in its own look', async ({ home, window }) => {
  await turnOnCorkboard(home, window);
  const main = window.getByRole('main');
  const board = main.locator('div.bg-frame');
  for (const colorScheme of ['dark', 'light'] as const) {
    await window.emulateMedia({ colorScheme });
    await expect(board).toHaveCSS('background-color', FRAME);
  }
  expect(await board.boundingBox()).toEqual(await main.boundingBox());

  const newNote = main.getByRole('button', { name: 'New note' });
  await newNote.press('Enter');
  await expect(main.getByRole('textbox', { name: 'Note text' })).toBeFocused();
  await window.keyboard.type('Buy coffee');
  await window.keyboard.press('Escape');
  const note = main.getByRole('button', { name: 'Buy coffee' });
  await expect(note).toBeFocused();
  await expect(note).toHaveCSS('font-family', /Corkboard Crayon/);
  await expect(note).toHaveCSS('outline-width', '3px');

  const before = await readPlace(window, 'Buy coffee');
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown']) await window.keyboard.press(key);
  const after = { x: before.x + 20, y: before.y + 10 };
  await expect.poll(() => readPlace(window, 'Buy coffee')).toEqual(after);
  await window.keyboard.press('Enter');
  await window.keyboard.type(' and milk');
  await window.keyboard.press('Escape');

  await window.keyboard.press('Tab');
  await window.keyboard.press('Enter');
  // The app's styles reach the menu.
  const menu = main.getByRole('menu');
  await expect(menu).toHaveCSS('background-color', 'rgb(255, 250, 240)');
  await menu.getByRole('menuitemradio', { name: 'Yellow' }).press('ArrowDown');
  await expect(menu.getByRole('menuitemradio', { name: 'Pink' })).toBeFocused();
  await window.keyboard.press('Enter');
  const paper = main.getByRole('article');
  await expect(paper).toHaveCSS('background-color', PINK);
  await expect(paper).toContainText('Buy coffee and milk');

  const trigger = main.getByRole('button', { name: 'Note menu' });
  await expect(trigger).toBeFocused();
  await window.keyboard.press('Enter');
  await expect(menu.getByRole('menuitemradio', { name: 'Yellow' })).toBeFocused();
  await window.keyboard.press('End');
  await expect(menu.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
  await window.keyboard.press('Enter');
  await expect(paper).toHaveCount(0);
  await expect(newNote).toBeFocused();
});

test('corkboard keeps notes after a restart', async ({ home, launchApp }) => {
  const first = await launchApp();
  const window = await first.firstWindow();
  await turnOnCorkboard(home, window);
  const main = window.getByRole('main');
  await main.getByRole('radio', { name: 'Blue' }).click();
  await main.getByRole('button', { name: 'New note' }).click();
  await window.keyboard.type('Call the dentist');
  await window.keyboard.press('Enter');
  await window.keyboard.type('Tue 10:00');
  await window.keyboard.press('Escape');

  const before = await readPlace(window, 'dentist');
  const note = main.getByRole('button', { name: 'Call the dentist' });
  await note.hover();
  await window.mouse.down();
  await window.mouse.move(700, 400, { steps: 5 });
  await window.mouse.up();
  const after = await readPlace(window, 'dentist');
  expect(after.x).toBeGreaterThan(before.x + 50);
  // A drag doesn't start an edit, but a click does.
  await expect(main.getByRole('textbox')).toHaveCount(0);
  await note.click();
  await expect(main.getByRole('textbox')).toBeFocused();
  await window.keyboard.press('Escape');

  // Off the edge of the board.
  await main.getByRole('button', { name: 'New note' }).click();
  await window.keyboard.type('Corner');
  await window.keyboard.press('Escape');
  await main.getByRole('button', { name: 'Corner' }).hover();
  await window.mouse.down();
  await window.mouse.move(5, 5, { steps: 5 });
  await window.mouse.up();
  await expect.poll(() => readPlace(window, 'Corner')).toEqual({ x: 0, y: 0 });
  const file = join(home.dir, '.offtab', 'data', 'corkboard', 'data.json');
  await expect.poll(() => readFile(file, 'utf8')).toMatch(/"x": ?0,/);
  await quit(first);

  const second = await launchApp();
  const reopened = await second.firstWindow();
  await sidebarLink(reopened, 'Corkboard').click();
  const paper = reopened.getByRole('article').filter({ hasText: 'dentist' });
  await expect(paper).toContainText('Call the dentist\nTue 10:00');
  await expect(paper).toHaveCSS('background-color', BLUE);
  expect(await readPlace(reopened, 'dentist')).toEqual(after);
});

test("corkboard's settings are for new notes", async ({ home, window }) => {
  await turnOnCorkboard(home, window);
  const main = window.getByRole('main');
  await main.getByRole('button', { name: 'New note' }).click();
  await expect(main.getByRole('article')).toHaveCSS('background-color', YELLOW);
  await expect(main.getByRole('article')).not.toHaveCSS('rotate', '0deg');

  const links = window.getByRole('navigation', { name: 'Main' }).getByRole('link');
  await links.filter({ hasText: 'Settings' }).first().click();
  await expect(main.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await main.getByRole('radio', { name: 'Yellow' }).press('ArrowRight');
  await expect(main.getByRole('radio', { name: 'Pink' })).toBeChecked();
  await main.getByRole('checkbox', { name: 'Tilt new notes' }).press('Space');
  await sidebarLink(window, 'Corkboard').click();
  await main.getByRole('button', { name: 'New note' }).click();
  const notes = main.getByRole('article');
  await expect(notes).toHaveCount(2);
  await expect(notes.last()).toHaveCSS('background-color', PINK);
  await expect(notes.last()).toHaveCSS('rotate', '0deg');
});
