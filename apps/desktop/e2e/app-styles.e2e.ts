import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const MANIFEST = {
  name: 'books',
  version: '1.0.0',
  displayName: 'Books',
  description: 'A reading list.',
  color: 'pink',
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Books' }] },
};

/** From `tokens.css`. */
const DARK = { panel: 'rgb(37, 40, 55)', muted: 'rgb(163, 167, 186)', ok: 'rgb(79, 208, 138)' };
const LIGHT = { panel: 'rgb(255, 255, 255)', muted: 'rgb(90, 95, 115)', ok: 'rgb(10, 122, 69)' };

/** Builds `apps/styled` with Vite and Tailwind, as an app author would. */
const buildApp = async (home: TestHome): Promise<void> => {
  const root = join(TEST_APPS_DIR, 'styled');
  const folder = join(home.dir, 'offtab-apps', 'books');
  await mkdir(folder);
  await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [tailwindcss()],
    build: {
      outDir: join(folder, 'ui'),
      lib: { entry: 'index.tsx', formats: ['es'], fileName: 'index', cssFileName: 'index' },
      rolldownOptions: { external: [/^react(?:-dom)?(?:\/|$)/, '@offtab/app-sdk'] },
    },
  });
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
};

const PINK = 'rgb(204, 47, 118)';
const ORANGE = 'rgb(217, 119, 6)';

/** The main button, and what the app adds to the end of the body. */
const expectAccent = async (window: Page, colour: string): Promise<void> => {
  const button = window.getByRole('main').getByRole('button', { name: 'Add book' });
  await expect(button).toHaveCSS('background-color', colour);
  await expect(window.getByText('In a menu')).toHaveCSS('background-color', colour);
};

const expectColours = async (window: Page, colours: typeof DARK): Promise<void> => {
  const main = window.getByRole('main');
  await expect(main.getByTestId('card')).toHaveCSS('background-color', colours.panel);
  await expect(main.getByText('Ready')).toHaveCSS('color', colours.ok);
  await expect(main.getByText('In the page')).toHaveCSS('color', colours.muted);
};

test("the SDK's components and Tailwind preset match Offtab, and leave its frame alone", async ({
  home,
  window,
}) => {
  await buildApp(home);
  await window.getByRole('switch', { name: 'Enable Books' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const row = sidebarLink(window, 'Books');
  await row.click();
  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Reading list');

  await expectColours(window, DARK);
  await window.emulateMedia({ colorScheme: 'light' });
  await expectColours(window, LIGHT);
  await expectAccent(window, PINK);

  const toggle = main.getByRole('switch', { name: 'Remind me' });
  await toggle.click();
  await expect(toggle).toBeChecked();

  // The app's own classes reach its page and what it adds to the body, but not the sidebar.
  await expect(main.getByText('In the page')).toHaveCSS('padding', '17px');
  await expect(window.getByText('In the body')).toHaveCSS('padding', '17px');
  await expect(main.getByText('In the page')).toHaveCSS('border-radius', '13px');
  await expect(row).toHaveCSS('border-radius', '8px');

  // Without a colour in app.json, the page is orange.
  const manifestPath = join(home.dir, 'offtab-apps', 'books', 'app.json');
  await writeFile(manifestPath, JSON.stringify({ ...MANIFEST, color: undefined }));
  await expectAccent(window, ORANGE);
});
