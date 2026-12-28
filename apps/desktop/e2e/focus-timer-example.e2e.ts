import { cp } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { ElectronApplication, Page } from '@playwright/test';
import type { OfftabApi } from '../src/preload';
import { expect, quit, test } from './fixtures';
import { sidebarLink } from './links';
import { popupTitles, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

const CREAM = 'rgb(255, 244, 232)';
const MINUTE_MS = 60_000;

interface LoadedFont {
  readonly family: string;
  readonly status: string;
}

const turnOnFocusTimer = async (home: TestHome, window: Page): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'focus-timer');
  await cp(join(APP_DIR, '../../examples/focus-timer'), folder, {
    recursive: true,
    filter: (path) => basename(path) !== 'node_modules',
  });
  await window.getByRole('switch', { name: 'Enable Focus Timer' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Focus Timer').click();
  await expect(window.getByRole('timer')).toHaveText('25:00', { timeout: 15_000 });
};

/** Saves a focus session that ends soon, as the shortest one in Settings is a minute. */
const runSessionFor = (window: Page, msLeft: number): Promise<void> =>
  window.evaluate(
    async ({ lengthMs, endsAt }) => {
      const { offtab } = globalThis as unknown as { offtab: OfftabApi };
      const today = { day: '', sessions: 0, minutes: 0 };
      const value = { session: 'focus', focusDone: 0, run: { lengthMs, endsAt }, today };
      await offtab.invoke('storage.setData', { name: 'focus-timer', key: 'timer', value });
      // Has the backend read it.
      await fetch('offtab://apps/focus-timer/api/timer');
    },
    { lengthMs: 25 * MINUTE_MS, endsAt: Date.now() + msLeft },
  );

const isWindowVisible = (app: ElectronApplication) =>
  app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible());

test("focus-timer keeps its own look, and doesn't change Offtab's", async ({ home, window }) => {
  await turnOnFocusTimer(home, window);
  const main = window.getByRole('main');
  const page = main.locator('.page');
  for (const colorScheme of ['dark', 'light'] as const) {
    await window.emulateMedia({ colorScheme });
    await expect(page).toHaveCSS('background-color', CREAM);
  }
  expect(await page.boundingBox()).toEqual(await main.boundingBox());

  const readFonts = () =>
    window.evaluate(() => {
      const { document } = globalThis as unknown as { document: { fonts: Iterable<LoadedFont> } };
      return [...document.fonts].map(({ family, status }) => `${family}: ${status}`);
    });
  expect((await readFonts()).join()).toMatch(/Focus Timer Metropolis"?: loaded/);
  await expect(main.getByRole('button', { name: 'Start' })).toHaveCSS('font-family', /Metropolis/);
  // The app has rules for every `button`.
  const bell = window.getByRole('button', { name: 'Notifications' });
  await expect(bell).toHaveCSS('font-family', /Archivo/);
  await expect(bell).toHaveCSS('font-size', '14px');
});

test('focus-timer works from the keyboard, and keeps going on other pages', async ({
  home,
  window,
}) => {
  await turnOnFocusTimer(home, window);
  const main = window.getByRole('main');
  await main.getByRole('button', { name: 'Long break' }).focus();
  await window.keyboard.press('Tab');
  await expect(main.getByRole('button', { name: 'Reset' })).toBeFocused();
  await window.keyboard.press('Tab');
  await expect(main.getByRole('button', { name: 'Start' })).toBeFocused();
  await expect(main.getByRole('button', { name: 'Start' })).toHaveCSS('outline-width', '3px');
  await window.keyboard.press('Enter');
  // Still focused, though its name has changed.
  await expect(main.getByRole('button', { name: 'Pause' })).toBeFocused();
  await expect(main.getByRole('timer')).toHaveText(/^24:/);
  const row = sidebarLink(window, 'Focus Timer');
  await expect(row).toContainText('24m');

  await sidebarLink(window, 'Manage apps').click();
  await row.click();
  await expect(main.getByRole('timer')).toHaveText(/^24:/);
  await main.getByRole('button', { name: 'Pause' }).press('Space');
  await expect(main.getByRole('button', { name: 'Resume' })).toBeVisible();
  await expect(row).not.toContainText('24m');

  await main.getByRole('button', { name: 'Settings' }).press('Enter');
  const focus = main.getByLabel('Focus, in minutes');
  await focus.fill('500');
  await focus.press('Tab');
  await focus.fill('50');
  await focus.press('Tab');
  await main.getByRole('button', { name: 'Back' }).click();
  // The paused session keeps its length.
  await expect(main.getByRole('timer')).toHaveText(/^24:/);
  await main.getByRole('button', { name: 'Reset' }).click();
  await expect(main.getByRole('timer')).toHaveText('50:00');
  await main.getByRole('button', { name: 'Skip to break' }).click();
  await expect(main).toContainText('No sessions yet today');
  await expect(main.getByRole('timer')).toHaveText(/^4:/);
});

test('focus-timer notifies while the window is closed', async ({ app, home, window }) => {
  await recordPopups(app);
  await turnOnFocusTimer(home, window);
  await runSessionFor(window, 4000);
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.close();
  });
  await expect.poll(() => isWindowVisible(app)).toBe(false);
  expect(await popupTitles(app)).toEqual([]);
  await expect.poll(() => popupTitles(app)).toEqual(['Focus Timer: Focus done']);
  expect(await isWindowVisible(app)).toBe(false);
});

test('focus-timer carries on after Offtab restarts', async ({ home, launchApp }) => {
  const first = await launchApp();
  const window = await first.firstWindow();
  await turnOnFocusTimer(home, window);
  await runSessionFor(window, 10.5 * MINUTE_MS);
  await quit(first);

  const second = await launchApp();
  const reopened = await second.firstWindow();
  await sidebarLink(reopened, 'Focus Timer').click();
  await expect(reopened.getByRole('timer')).toHaveText(/^(?:10|9):/, { timeout: 15_000 });
  await expect(reopened.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(sidebarLink(reopened, 'Focus Timer')).toContainText(/(?:10|9)m/);
});
