import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { APP_DIR } from './test-home';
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
      lib: { entry: join(APP_DIR, 'e2e/apps/counter.tsx'), formats: ['es'], fileName: 'index' },
      rolldownOptions: { external },
    },
  });
  const ui = { entry: 'ui/index.js', pages: [{ route: '/', label: 'Home' }] };
  const manifest = { name, version: '1.0.0', displayName: name, description: 'A test.', ui };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
};

/** Turns the app on, then mounts it in the page and uses its hooks. */
const mountAndCount = async (window: Page, name: string): Promise<void> => {
  await window.getByRole('switch', { name: `Enable ${name}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('dialog')).toBeHidden();
  await window.evaluate(`(async () => {
    const app = await import('offtab://apps/${name}/ui/index.js');
    app.mount(document.body.appendChild(document.createElement('div')));
  })()`);
  await window.getByRole('button', { name: 'Count 0' }).dispatchEvent('click');
  await expect(window.getByRole('button', { name: 'Count 1' })).toBeAttached();
};

const logOf = (home: TestHome): Promise<string> =>
  readFile(join(home.dir, '.offtab', 'logs', 'main.log'), 'utf8');

test("an app that leaves React external uses Offtab's copy", async ({ home, window }) => {
  await buildApp(home, 'shared', [REACT]);
  await mountAndCount(window, 'shared');
  expect(await logOf(home)).not.toContain('bundles its own React');

  const isShared = await window.evaluate(`(async () => {
    const [react, dom] = await Promise.all([import('react'), import('react-dom')]);
    return react.default === __offtabModules.react.default && typeof dom.createPortal === 'function';
  })()`);
  expect(isShared).toBe(true);
});

test('an app with its own React still works, with a warning in the log', async ({
  home,
  window,
}) => {
  await buildApp(home, 'own', []);
  await mountAndCount(window, 'own');
  expect(await logOf(home)).toContain('bundles its own React');
});
