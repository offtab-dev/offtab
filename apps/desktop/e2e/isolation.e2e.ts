import { copyFile, cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';
import { APP_DIR, TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const FONT = 'node_modules/@fontsource-variable/jetbrains-mono/files';
const PAPER = 'rgb(255, 230, 128)';
const RED = 'rgb(255, 0, 0)';

const folderFor = (home: TestHome, name: string): string => join(home.dir, 'offtab-apps', name);

/** Builds `apps/paper` with Vite, the whole of Tailwind and a font, as an app author would. */
const buildPaper = async (home: TestHome): Promise<void> => {
  const root = join(TEST_APPS_DIR, 'paper');
  const folder = folderFor(home, 'paper');
  await mkdir(folder);
  await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [tailwindcss()],
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      outDir: join(folder, 'ui'),
      lib: { entry: 'index.tsx', formats: ['es'], fileName: 'index', cssFileName: 'index' },
      rolldownOptions: { external: [/^react(?:-dom)?(?:\/|$)/, '@offtab/app-sdk'] },
    },
  });
  const font = join(APP_DIR, FONT, 'jetbrains-mono-latin-wght-normal.woff2');
  await copyFile(font, join(folder, 'ui', 'font.woff2'));
  await copyFile(join(root, 'app.json'), join(folder, 'app.json'));
};

const open = async (window: Page, name: string): Promise<void> => {
  await window.getByRole('switch', { name: `Enable ${name}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, name).click();
};

test("an isolated app's CSS and Offtab's don't affect each other", async ({ home, window }) => {
  await cp(join(TEST_APPS_DIR, 'loud'), folderFor(home, 'loud'), { recursive: true });
  await open(window, 'Loud');
  const main = window.getByRole('main');
  const heading = main.getByRole('heading', { level: 1 });
  await expect(heading).toHaveCSS('color', RED);
  await expect(heading).toHaveCSS('letter-spacing', '4px');
  await expect(main.getByText('Loud note')).toHaveCSS('color', RED);
  // The browser's own styles, not Offtab's.
  await expect(heading).toHaveCSS('font-size', '32px');
  await expect(heading).not.toHaveCSS('margin-top', '0px');
  await expect(heading).not.toHaveCSS('font-family', /Archivo/);

  const manageApps = sidebarLink(window, 'Manage apps');
  await expect(manageApps).not.toHaveCSS('color', RED);
  await expect(manageApps).toHaveCSS('letter-spacing', 'normal');
  await manageApps.click();
  await expect(main.getByRole('heading', { level: 1 })).not.toHaveCSS('color', RED);
});

test('an isolated React app keeps its styles, font, menus and keyboard', async ({
  home,
  window,
}) => {
  await buildPaper(home);
  await open(window, 'Paper');
  const main = window.getByRole('main');
  const page = main.locator('div.bg-paper');
  await expect(page).toHaveCSS('background-color', PAPER);
  expect(await page.boundingBox()).toEqual(await main.boundingBox());

  // Tailwind's `@property` rules.
  const card = main.getByText('Card');
  await expect(card).toHaveCSS('border-style', 'solid');
  await expect(card).toHaveCSS('translate', '8px');
  await expect(card).not.toHaveCSS('box-shadow', 'none');

  // Every letter is as wide in a monospaced font.
  const widthOf = async (text: string) => (await main.getByText(text).boundingBox())?.width;
  expect(await widthOf('iiiii')).toBe(await widthOf('WWWWW'));

  const heading = main.getByRole('heading', { level: 1 });
  const input = main.getByRole('textbox', { name: 'Note' });
  await input.click();
  await window.keyboard.type('Milk');
  await expect(heading).toHaveText('Yellow note: Milk');
  await window.keyboard.press('Escape');
  await expect(heading).toHaveText('Yellow note:');

  await window.keyboard.press('Tab');
  await window.keyboard.press('Enter');
  const menu = main.getByRole('menu');
  await expect(menu).toHaveCSS('background-color', PAPER);
  await expect(menu).toHaveCSS('padding', '7px');
  await expect(menu.getByRole('menuitem', { name: 'Pink' })).toBeFocused();
  await window.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitem', { name: 'Blue' })).toBeFocused();
  await window.keyboard.press('Enter');
  await expect(heading).toHaveText('Blue note:');
  await expect(menu).toBeHidden();

  await window.keyboard.press('ControlOrMeta+k');
  await expect(window.getByRole('dialog')).toBeVisible();
});
