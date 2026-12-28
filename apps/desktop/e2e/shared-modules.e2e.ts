import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { openAppPage, sidebarLink } from './links';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const REACT = /^react(?:-dom)?(?:\/|$)/;

/** Builds `apps/counter.tsx` into an app, as an app author would. */
const buildApp = async (home: TestHome, name: string, external: RegExp[]): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', name);
  await mkdir(folder);
  await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      outDir: join(folder, 'ui'),
      lib: { entry: join(TEST_APPS_DIR, 'counter.tsx'), formats: ['es'], fileName: 'index' },
      rolldownOptions: { external },
    },
  });
  const pages = [
    { route: '/', label: 'Component' },
    { route: '/mount', label: 'Mount', mountFunction: 'mount' },
  ];
  const ui = { entry: 'ui/index.js', pages };
  const manifest = { name, version: '1.0.0', displayName: name, description: 'A test.', ui };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
};

const open = async (window: Page, name: string): Promise<void> => {
  await window.getByRole('switch', { name: `Enable ${name}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, name).click();
};

const count = async (window: Page): Promise<void> => {
  await window.getByRole('button', { name: 'Count 0' }).click();
  await expect(window.getByRole('button', { name: 'Count 1' })).toBeVisible();
};

const logOf = (home: TestHome): Promise<string> =>
  readFile(join(home.dir, '.offtab', 'logs', 'main.log'), 'utf8');

test("an app that leaves React external uses Offtab's copy", async ({ home, window }) => {
  await buildApp(home, 'shared', [REACT]);
  await open(window, 'shared');
  await count(window);
  await openAppPage(window, 'shared', '/mount');
  await count(window);
  expect(await logOf(home)).not.toContain('bundles its own React');
});

test('an app with its own React works with mount(), and says why its component fails', async ({
  home,
  window,
}) => {
  await buildApp(home, 'own', []);
  await open(window, 'own');
  await expect(window.getByRole('alert')).toContainText('Leave react and react-dom out');
  await openAppPage(window, 'own', '/mount');
  await count(window);
  expect(await logOf(home)).toContain('bundles its own React');
});
