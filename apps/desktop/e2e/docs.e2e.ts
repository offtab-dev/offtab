import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { popupTitles, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

/** A backend takes a moment to start. */
const READY = { timeout: 15_000 };

/** The files that one part of the guide says to write, by path. */
const filesIn = (part: string): ReadonlyMap<string, string> =>
  new Map(
    [...part.matchAll(/```\w+ title="([^"]+)"\n(.*?)```/gs)].map(([, path = '', code = '']) => [
      path,
      code,
    ]),
  );

const readParts = async (): Promise<readonly string[]> => {
  const guide = await readFile(join(APP_DIR, '../../docs/first-app.md'), 'utf8');
  return guide.split(/^## \d\. .*$/m).slice(1);
};

const writeFiles = async (home: TestHome, files: ReadonlyMap<string, string>): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'stretch');
  await mkdir(join(folder, 'ui'), { recursive: true });
  for (const [path, code] of files) await writeFile(join(folder, path), code);
};

const leaveAndComeBack = async (window: Page): Promise<void> => {
  await sidebarLink(window, 'Settings').click();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await sidebarLink(window, 'Stretch').click();
};

test('"Make your first app" gives an app that works after each part', async ({
  app,
  home,
  window,
}) => {
  test.slow();
  await recordPopups(app);
  const [page = '', backend = '', reminder = ''] = await readParts();
  const main = window.getByRole('main');
  const start = main.getByRole('button', { name: 'Start' });
  const stop = main.getByRole('button', { name: 'Stop' });

  await writeFiles(home, filesIn(page));
  await window.getByRole('switch', { name: 'Enable Stretch' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Stretch').click();
  await expect(start).toHaveCSS('background-color', 'rgb(11, 127, 136)');
  await start.click();
  await expect(stop).toBeVisible();
  await leaveAndComeBack(window);
  await expect(start).toBeVisible();

  await writeFiles(home, filesIn(backend));
  await openDetails(window, 'Stretch');
  await main.getByRole('button', { name: 'Review permissions' }).click();
  await window.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  await expect(main.getByText('Running', { exact: true })).toBeVisible(READY);
  await main.getByRole('button', { name: 'Restart' }).click();
  await expect(main.getByText('Running', { exact: true })).toBeVisible(READY);
  await sidebarLink(window, 'Stretch').click();
  await start.click();
  await expect(stop).toBeVisible();
  await leaveAndComeBack(window);
  await expect(stop).toBeVisible();

  const server = filesIn(reminder).get('server.js') ?? '';
  // A few seconds, so the test doesn't wait a minute.
  const quickServer = server.replace('const MINUTES = 1;', 'const MINUTES = 0.05;');
  expect(quickServer).not.toBe(server);
  await writeFiles(home, new Map([['server.js', quickServer]]));
  await window.getByRole('banner').getByRole('button', { name: 'Restart' }).click();
  await expect(start).toBeVisible(READY);
  await start.click();
  await expect(stop).toBeVisible(READY);
  await sidebarLink(window, 'Settings').click();
  await expect.poll(() => popupTitles(app), READY).toContain('Stretch: Time to stretch');
});
