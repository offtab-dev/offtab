import { cp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { TEST_APPS_DIR } from './test-home';

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Home' }] },
};

const statusOf = (window: Page, path: string): Promise<number> =>
  window.evaluate(async (url) => (await fetch(url)).status, `offtab://apps/${path}`);

test("Offtab's page can load an enabled app's files, and nothing else", async ({
  home,
  window,
}) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await cp(join(TEST_APPS_DIR, 'greeting'), join(folder, 'ui'), { recursive: true });
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  const toggle = window.getByRole('switch', { name: 'Enable Hello' });
  await expect(toggle).toBeVisible();
  expect(await statusOf(window, 'hello/ui/index.js')).toBe(404);

  await toggle.click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(toggle).toBeChecked();
  const greeting = await window.evaluate(async () => {
    const url = 'offtab://apps/hello/ui/index.js';
    return ((await import(url)) as { greeting: string }).greeting;
  });
  expect(greeting).toBe('Hello, world');
  await window.addStyleTag({ url: 'offtab://apps/hello/ui/style.css' });
  await expect(window.locator('body')).toHaveCSS('outline-offset', '7px');

  expect(await statusOf(window, 'hello/ui/index.js')).toBe(200);
  expect(await statusOf(window, 'hello/ui/%2e%2e%2fapp.json')).toBe(404);

  await toggle.click();
  await expect(toggle).not.toBeChecked();
  expect(await statusOf(window, 'hello/ui/index.js')).toBe(404);
});
