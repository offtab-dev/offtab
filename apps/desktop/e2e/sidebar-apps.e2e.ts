import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const SLOW_HOOK_SECONDS = 5;

interface AppOptions {
  readonly sidebar?: { section?: string; order?: number };
  readonly setup?: Record<string, string>;
}

const addApp = async (home: TestHome, name: string, { sidebar, setup }: AppOptions = {}) => {
  const path = join(home.dir, 'offtab-apps', name);
  await mkdir(join(path, 'ui'), { recursive: true });
  await copyFile(join(TEST_APPS_DIR, 'shows-name.js'), join(path, 'ui', 'index.js'));
  const pages = [{ route: '/', label: 'Home', icon: 'Trophy' }];
  const ui = { entry: 'ui/index.js', pages, sidebar };
  const manifest = { name, version: '1.0.0', displayName: name, description: 'A test.', ui, setup };
  await writeFile(join(path, 'app.json'), JSON.stringify(manifest));
  return path;
};

const turnOn = async (window: Page, name: string): Promise<void> => {
  await window.getByRole('switch', { name: `Enable ${name}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('dialog')).toBeHidden();
};

const sidebarOf = (window: Page) => window.getByRole('navigation', { name: 'Main' });

test('enabled apps appear in their sections, in order', async ({ home, window }) => {
  await addApp(home, 'alpha');
  await addApp(home, 'first', { sidebar: { order: 1 } });
  await addApp(home, 'tool', { sidebar: { section: 'Tools', order: 20 } });
  const sidebar = sidebarOf(window);
  await expect(sidebar).toContainText('No apps turned on.');

  for (const name of ['alpha', 'first', 'tool']) await turnOn(window, name);
  await expect(sidebar.getByRole('region', { name: 'Apps' }).getByRole('link')).toHaveText([
    'first',
    'alpha',
  ]);
  await expect(sidebar.getByRole('region', { name: 'Tools' }).getByRole('link')).toHaveText('tool');

  await sidebar.getByRole('link', { name: 'alpha' }).click();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('alpha');
  await expect(window.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText('Apps/alpha');
});

test('turning an app off removes its row at once', async ({ home, window }) => {
  const wait = `node -e "setTimeout(() => {}, ${String(SLOW_HOOK_SECONDS * 1000)})"`;
  await addApp(home, 'hello', { setup: { onDisable: wait } });
  await turnOn(window, 'hello');
  const row = sidebarOf(window).getByRole('link', { name: 'hello' });
  await expect(row).toBeVisible();
  const toggle = window.getByRole('switch', { name: 'Enable hello' });
  await toggle.click();
  // Sooner than the hook ends.
  await expect(row).toBeHidden({ timeout: 2000 });
  await expect(toggle).not.toBeChecked({ timeout: 15_000 });
});

test('a row only opens its app, even when collapsed', async ({ home, window }) => {
  await addApp(home, 'hello');
  await turnOn(window, 'hello');
  const row = sidebarOf(window).getByRole('link', { name: 'hello' });
  await row.click({ button: 'right' });
  await expect(window.getByRole('menu')).toBeHidden();
  await expect(sidebarOf(window).getByRole('button', { name: 'hello menu' })).toBeHidden();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Manage apps');

  await window.getByRole('button', { name: 'Collapse sidebar' }).click();
  await row.click();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('hello');
});
