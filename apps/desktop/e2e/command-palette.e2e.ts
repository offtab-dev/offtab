import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

// cspell:ignore sttngs qqqzzz

const shortcut = process.platform === 'darwin' ? 'Meta+k' : 'Control+k';
const FOCUS_WAIT_MS = 1000;

/**
 * Presses the shortcut until the palette's search box has focus. React adds the shortcut's
 * listener just after the first paint, so a press straight after the page appears can be missed.
 */
const openPalette = async (window: Page) => {
  const search = window.getByRole('dialog', { name: 'Command palette' }).getByRole('combobox');
  await expect(async () => {
    if (!(await search.isVisible())) await window.keyboard.press(shortcut);
    await expect(search).toBeFocused({ timeout: FOCUS_WAIT_MS });
  }).toPass();
};

test('Ctrl/Cmd+K and the Search button open the palette, and Esc closes it', async ({ window }) => {
  const palette = window.getByRole('dialog', { name: 'Command palette' });
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();

  await openPalette(window);
  await expect(palette).toBeVisible();
  await window.keyboard.press('Escape');
  await expect(palette).toBeHidden();

  await window.getByRole('button', { name: 'Search' }).click();
  await expect(palette).toBeVisible();
  await window.keyboard.press(shortcut);
  await expect(palette).toBeHidden();
});

test('fuzzy search finds a page and Enter goes to it', async ({ window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();
  await openPalette(window);
  await window.keyboard.type('sttngs');

  const options = window.getByRole('option');
  await expect(options.first()).toHaveText('Settings');
  await window.keyboard.press('Enter');
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await expect(window.getByRole('dialog', { name: 'Command palette' })).toBeHidden();
});

test('arrow keys move through the commands', async ({ window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();
  await openPalette(window);

  const selected = window.locator('[role="option"][aria-selected="true"]');
  await expect(selected).toHaveText('Manage apps');
  await window.keyboard.press('ArrowDown');
  await expect(selected).toHaveText('Notifications');
  await window.keyboard.press('Enter');
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Notifications');
});

test('a search with no match says so', async ({ window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();
  await openPalette(window);
  await window.keyboard.type('qqqzzz');
  await expect(window.getByText('No matching commands.')).toBeVisible();
});

test('switching theme applies it and keeps it after a restart', async ({ launchApp }) => {
  // Two launches and quits, which take a while on CI's macOS runners.
  test.slow();
  const first = await launchApp();
  const window = await first.firstWindow();
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(window.locator('html')).toHaveClass(/dark/);

  await openPalette(window);
  await window.keyboard.type('light theme');
  await window.keyboard.press('Enter');
  await expect(window.locator('html')).not.toHaveClass(/dark/);
  await first.close();

  const second = await launchApp();
  const reopened = await second.firstWindow();
  await expect(reopened.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(reopened.locator('html')).not.toHaveClass(/dark/);

  await openPalette(reopened);
  await expect(reopened.getByRole('option', { name: 'Switch to dark theme' })).toBeVisible();
  await second.close();
});
