import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { TEST_APPS_DIR } from './test-home';

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  ui: {
    entry: 'ui/index.js',
    pages: [
      { route: '/', label: 'Hooks' },
      { route: '/plain', label: 'Plain', mountFunction: 'mountPlain' },
      { route: '/react', label: 'Own root', mountFunction: 'mountReact' },
    ],
  },
};

const switchTheme = async (window: Page): Promise<void> => {
  await window.keyboard.press('ControlOrMeta+k');
  await window.keyboard.type('theme');
  await window.keyboard.press('Enter');
};

test('hooks and plain functions give an app its details, theme, pages and badge', async ({
  home,
  window,
}) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await copyFile(join(TEST_APPS_DIR, 'sdk.js'), join(folder, 'ui', 'index.js'));
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  const toggle = window.getByRole('switch', { name: 'Enable Hello' });
  await toggle.click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const row = window.getByRole('link', { name: 'Hello' });
  await row.click();

  const main = window.getByRole('main');
  await expect(main).toHaveText('Hello 1.0.0 is dark');
  await expect(row).toHaveText('Hello99+');
  await switchTheme(window);
  await expect(main).toHaveText('Hello 1.0.0 is light');

  await main.getByRole('button').click();
  await expect(window).toHaveURL(/#\/apps\/hello\/plain$/);
  await expect(main).toHaveText('Hello 1.0.0 is light');
  await expect(row).toHaveText('Hello3');
  await switchTheme(window);
  await expect(main).toHaveText('Hello 1.0.0 is dark');

  await window.getByRole('link', { name: 'Own root' }).click();
  await expect(main.getByRole('button')).toHaveText('Hello 1.0.0 is dark');
  await expect(row).toHaveText('Hello99+');

  await window.getByRole('link', { name: 'Manage apps' }).click();
  await expect(row).toHaveText('Hello99+');
  await toggle.click();
  await expect(row).toBeHidden();
  await expect(toggle).toBeEnabled();
  await toggle.click();
  await expect(row).toHaveText('Hello');
});
