import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ElectronApplication, Page } from '@playwright/test';
import { z } from 'zod';
import type { OfftabApi } from '../src/preload';
import type { NotificationTarget } from '../src/shared/notification';
import { expect, test } from './fixtures';
import { APP_DIR, TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const MANIFEST = {
  name: 'matchday',
  version: '1.0.0',
  displayName: 'Matchday',
  description: 'Football scores.',
  iconPath: 'icon.png',
  ui: {
    entry: 'ui/index.js',
    pages: [
      { route: '/', label: 'Today' },
      { route: '/scores', label: 'Scores', mountFunction: 'showMore' },
    ],
  },
};

const savedSchema = z.array(z.object({ title: z.string(), isRead: z.boolean() }));

const readSaved = async (home: TestHome) => {
  const text = await readFile(join(home.dir, '.offtab', 'notifications.json'), 'utf8');
  return savedSchema.parse(JSON.parse(text));
};

const turnOnApp = async (home: TestHome, window: Page): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'matchday');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await copyFile(join(TEST_APPS_DIR, 'two-pages.js'), join(folder, 'ui', 'index.js'));
  await copyFile(join(APP_DIR, 'resources', 'tray.png'), join(folder, 'icon.png'));
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  await window.getByRole('switch', { name: 'Enable Matchday' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('link', { name: 'Matchday' })).toBeVisible();
};

/** Records pop-ups and links instead of showing them on the computer running the tests. */
const recordPopups = (app: ElectronApplication): Promise<void> =>
  app.evaluate(({ Notification, shell }) => {
    const seen = { popups: [] as Electron.Notification[], links: [] as string[] };
    Object.assign(globalThis, { seen });
    Notification.isSupported = () => true;
    // eslint-disable-next-line no-restricted-syntax -- It needs `this`, the pop-up being shown.
    Notification.prototype.show = function show(this: Electron.Notification) {
      seen.popups.push(this);
    };
    shell.openExternal = (url) => {
      seen.links.push(url);
      return Promise.resolve();
    };
  });

interface Seen {
  readonly seen: { readonly popups: Electron.Notification[]; readonly links: string[] };
}

const popupTitles = (app: ElectronApplication): Promise<string[]> =>
  app.evaluate(() => (globalThis as unknown as Seen).seen.popups.map(({ title }) => title));

const openedLinks = (app: ElectronApplication): Promise<string[]> =>
  app.evaluate(() => (globalThis as unknown as Seen).seen.links);

const clickLastPopup = (app: ElectronApplication): Promise<void> =>
  app.evaluate(() => {
    (globalThis as unknown as Seen).seen.popups.at(-1)?.emit('click');
  });

const send = (window: Page, title: string, target: NotificationTarget | null): Promise<void> =>
  window.evaluate(
    async (notification) => {
      const { offtab } = globalThis as unknown as { offtab: OfftabApi };
      await offtab.invoke('notifications.send', notification);
    },
    { app: 'matchday', title, body: '1-0', target },
  );

test('clicking a pop-up opens its page, even when the window is hidden', async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  await send(window, 'Goal', { kind: 'route', route: '/scores' });
  expect(await popupTitles(app)).toEqual(['Matchday: Goal']);
  expect(await readSaved(home)).toEqual([{ title: 'Goal', isRead: false }]);

  await window.evaluate(() => {
    Object.assign(globalThis, { hasReloaded: false });
  });
  await window.getByRole('button', { name: 'Close', exact: true }).click();
  const isVisible = () =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible());
  await expect.poll(isVisible).toBe(false);

  await clickLastPopup(app);
  await expect.poll(isVisible).toBe(true);
  const main = window.getByRole('main');
  await expect(main).toHaveText('More from Matchday 1.0.0');
  expect(await readSaved(home)).toEqual([{ title: 'Goal', isRead: true }]);

  // Already on that page.
  await clickLastPopup(app);
  await expect(main).toHaveText('More from Matchday 1.0.0');
  expect(await window.evaluate(() => Reflect.get(globalThis, 'hasReloaded') as unknown)).toBe(
    false,
  );
});

test('clicking a pop-up opens its link in the browser, but only a web link', async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  await send(window, 'Report', { kind: 'link', url: 'https://example.com/report' });
  await clickLastPopup(app);
  expect(await openedLinks(app)).toEqual(['https://example.com/report']);
  await expect(window).toHaveURL(/#\/apps$/);

  const unsafe = send(window, 'Passwords', { kind: 'link', url: 'file:///etc/passwd' });
  await expect(unsafe).rejects.toThrow('INVALID_LINK');
  expect(await popupTitles(app)).toEqual(['Matchday: Report']);
});
