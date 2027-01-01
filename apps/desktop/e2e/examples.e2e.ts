import { cp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ElectronApplication, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { popupTitles, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';
import { waitForBackend } from './wait-for-backend';

const ORANGE = 'rgb(245, 158, 11)';
const EXAMPLES_DIR = join(APP_DIR, '../../examples');

const folderFor = (home: TestHome, name: string): string => join(home.dir, 'offtab-apps', name);

/** The page carries on, with no message and no unhandled error. */
const notifyWhileOff = async (
  app: ElectronApplication,
  window: Page,
  displayName: string,
): Promise<void> => {
  const errors: Error[] = [];
  window.on('pageerror', (error) => errors.push(error));
  const popups = await popupTitles(app);
  const main = window.getByRole('main');
  const permission = main.getByRole('switch', { name: 'Send you notifications' });
  await openDetails(window, displayName);
  await permission.click();
  await expect(permission).not.toBeChecked();

  await sidebarLink(window, displayName).click();
  await main.getByRole('button', { name: 'Notify me' }).click();
  await main.getByRole('button', { name: 'Say hello' }).click();
  await expect(main).toContainText('Hellos so far: 1');
  await expect(main).not.toContainText('turned off');
  expect(await popupTitles(app)).toEqual(popups);
  expect(errors).toEqual([]);

  await openDetails(window, displayName);
  await permission.click();
  await expect(permission).toBeChecked();
};

/** The sidebar shows one unread notification, until the panel's button is chosen. */
const clearUnread = async (
  window: Page,
  displayName: string,
  button: 'Mark all read' | 'Clear',
): Promise<void> => {
  const row = sidebarLink(window, displayName);
  await expect(row).toHaveText(`${displayName}1`);
  // Offtab's own parts stay orange.
  await expect(row.getByText('1', { exact: true })).toHaveCSS('background-color', ORANGE);

  await window.getByRole('button', { name: 'Notifications' }).click();
  const panel = window.getByRole('dialog', { name: 'Notifications' });
  const group = panel.getByRole('region', { name: displayName });
  await expect(group.getByRole('listitem')).toContainText(['Hellos so far: 1']);
  await panel.getByRole('button', { name: button }).click();
  await window.keyboard.press('Escape');
  await expect(row).toHaveText(displayName);
};

/** The examples without a backend do the same, so they can be compared. */
const useExample = async (
  app: ElectronApplication,
  window: Page,
  displayName: string,
  colour: string,
): Promise<void> => {
  await recordPopups(app);
  await window.getByRole('switch', { name: `Enable ${displayName}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const row = sidebarLink(window, displayName);
  await row.click();

  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(displayName);
  await expect(main).toContainText('Offtab is using its dark theme.');
  const button = main.getByRole('button', { name: 'Say hello' });
  await expect(button).toHaveCSS('background-color', colour);
  await button.click();
  await expect(main).toContainText('Hellos so far: 1');
  await expect(row).toHaveText(displayName);

  await main.getByRole('button', { name: 'Notify me' }).click();
  await expect.poll(() => popupTitles(app)).toEqual([`${displayName}: Hello`]);
  await clearUnread(window, displayName, 'Mark all read');
  await window.emulateMedia({ colorScheme: 'light' });
  await expect(main).toContainText('Offtab is using its light theme.');
  await expect(main).toContainText('Hellos so far: 1');

  await notifyWhileOff(app, window, displayName);
  await sidebarLink(window, 'Manage apps').click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
};

test('hello-react works', async ({ app, home, window }) => {
  const source = join(EXAMPLES_DIR, 'hello-react');
  const folder = folderFor(home, 'hello-react');
  // Only its source: Offtab builds the pages, and nothing needs to be installed.
  await cp(join(source, 'src'), join(folder, 'src'), { recursive: true });
  await cp(join(source, 'app.json'), join(folder, 'app.json'));
  await useExample(app, window, 'Hello React', 'rgb(60, 180, 238)');

  await openDetails(window, 'Hello React');
  await window.getByRole('link', { name: "Open Hello React's settings" }).click();
  const main = window.getByRole('main');
  await main.getByLabel('Greeting').selectOption('Hi');
  await main.getByLabel('Your name').fill('Zoë');
  const row = sidebarLink(window, 'Hello React');
  await row.click();
  await main.getByRole('button', { name: 'Say hello' }).click();
  await main.getByRole('button', { name: 'Notify me' }).click();
  await expect.poll(() => popupTitles(app)).toContain('Hello React: Hi, Zoë');
});

test('hello-vanilla works, and takes its styles with it', async ({ app, home, window }) => {
  const folder = folderFor(home, 'hello-vanilla');
  await cp(join(EXAMPLES_DIR, 'hello-vanilla'), folder, { recursive: true });
  await useExample(app, window, 'Hello Vanilla', 'rgb(204, 47, 118)');
  await expect(window.locator('link[href*="/hello-vanilla/"]')).toHaveCount(0);
});

/** The port each time the backend was ready, oldest first. */
const readPorts = async (home: TestHome, name: string): Promise<string[]> => {
  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', `${name}.log`), 'utf8');
  return [...log.matchAll(/ready on port (\d+)/g)].map(([, port = '']) => port);
};

for (const [name, displayName] of [
  ['hello-node', 'Hello Node'],
  ['hello-python', 'Hello Python'],
] as const) {
  test(`${name} works, and only answers Offtab`, async ({ app, home, window }) => {
    await recordPopups(app);
    await cp(join(EXAMPLES_DIR, name), folderFor(home, name), { recursive: true });
    await window.getByRole('switch', { name: `Enable ${displayName}` }).click();
    await window.getByRole('button', { name: 'Turn on' }).click();
    await waitForBackend(window, name);

    const main = window.getByRole('main');
    await sidebarLink(window, displayName).click();
    await expect(main).toContainText('Hellos so far: 0');
    await main.getByRole('button', { name: 'Say hello' }).click();
    await expect(main).toContainText('Hellos so far: 1');

    await expect.poll(() => popupTitles(app)).toEqual([`${displayName}: Hello`]);
    await clearUnread(window, displayName, 'Clear');

    const [port = ''] = await readPorts(home, name);
    const url = `http://127.0.0.1:${port}`;
    expect((await fetch(`${url}/health`)).status).toBe(200);
    expect((await fetch(`${url}/api/hellos`)).status).toBe(401);
    expect((await fetch(`${url}/api/hellos`, { method: 'POST' })).status).toBe(401);

    // The count is still there after a restart, and the refused request didn't add to it.
    await openDetails(window, displayName);
    await main.getByRole('button', { name: 'Restart' }).click();
    const starts = async () => (await readPorts(home, name)).length;
    await expect.poll(starts, { timeout: 15_000 }).toBe(2);
    await sidebarLink(window, displayName).click();
    await expect(main).toContainText('Hellos so far: 1');
  });
}
