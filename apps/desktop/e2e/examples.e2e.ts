import { copyFile, cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

const EXAMPLES_DIR = join(APP_DIR, '../../examples');

const folderFor = (home: TestHome, name: string): string => join(home.dir, 'offtab-apps', name);

/** Both examples do the same, so they can be compared. */
const useExample = async (window: Page, displayName: string): Promise<void> => {
  await window.getByRole('switch', { name: `Enable ${displayName}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const row = window.getByRole('link', { name: displayName });
  await row.click();

  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(displayName);
  await expect(main).toContainText('Offtab is using its dark theme.');
  const button = main.getByRole('button', { name: 'Say hello' });
  await expect(button).toHaveCSS('background-color', 'rgb(245, 158, 11)');
  await button.click();
  await expect(main).toContainText('Hellos so far: 1');
  await expect(row).toHaveText(`${displayName}1`);

  await window.keyboard.press('ControlOrMeta+k');
  await window.keyboard.type('theme');
  await window.keyboard.press('Enter');
  await expect(main).toContainText('Offtab is using its light theme.');
  await expect(main).toContainText('Hellos so far: 1');

  await window.getByRole('link', { name: 'Manage apps' }).click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
};

test('hello-react works', async ({ home, window }) => {
  const source = join(EXAMPLES_DIR, 'hello-react');
  const folder = folderFor(home, 'hello-react');
  await mkdir(folder);
  // Built here with its own config, so the test never uses an old build.
  await build({ root: source, logLevel: 'silent', build: { outDir: join(folder, 'ui') } });
  await copyFile(join(source, 'app.json'), join(folder, 'app.json'));
  await useExample(window, 'Hello React');
});

test('hello-vanilla works, and takes its styles with it', async ({ home, window }) => {
  const folder = folderFor(home, 'hello-vanilla');
  await cp(join(EXAMPLES_DIR, 'hello-vanilla'), folder, { recursive: true });
  await useExample(window, 'Hello Vanilla');
  await expect(window.locator('link[href*="/hello-vanilla/"]')).toHaveCount(0);
});
