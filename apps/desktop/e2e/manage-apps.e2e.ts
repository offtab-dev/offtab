import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import type { TestHome } from './test-home';

const MANIFEST = {
  name: 'hello',
  version: '1.2.0',
  displayName: 'Hello',
  description: 'Says hello.',
  permissions: { notifications: true, network: ['api.example.com'] },
  setup: { onEnable: 'echo ready' },
};

const addApp = async (home: TestHome, folder: string, manifest: object): Promise<string> => {
  const path = join(home.dir, 'offtab-apps', folder);
  await mkdir(path, { recursive: true });
  await writeFile(join(path, 'app.json'), JSON.stringify(manifest));
  return path;
};

const savedAppsIn = async (home: TestHome): Promise<unknown> =>
  JSON.parse(await readFile(join(home.dir, '.offtab', 'apps.json'), 'utf8'));

test('a new app is reviewed before it runs, then turns on and off', async ({ home, window }) => {
  await expect(window.getByRole('heading', { name: 'No apps yet' })).toBeVisible();
  await addApp(home, 'hello', MANIFEST);

  const tile = window.getByRole('listitem').filter({ hasText: 'Hello' });
  await expect(tile).toContainText('1.2.0');
  await expect(tile).toContainText(join('~', 'offtab-apps', 'hello'));
  const toggle = tile.getByRole('switch', { name: 'Enable Hello' });
  await expect(toggle).not.toBeChecked();

  await toggle.click();
  const review = window.getByRole('dialog', { name: 'Review Hello' });
  await expect(review).toContainText('Send you notifications');
  await expect(review).toContainText('Connect to api.example.com');
  await expect(review).toContainText('echo ready');
  await review.getByRole('button', { name: 'Cancel' }).click();
  await expect(toggle).not.toBeChecked();
  await expect(savedAppsIn(home)).rejects.toThrow();

  await toggle.click();
  await review.getByRole('button', { name: 'Turn on' }).click();
  await expect(review).toBeHidden();
  await expect(toggle).toBeChecked();

  // Already reviewed, so it turns off and on without asking.
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
});

test('a failing setup command says why and leaves the app off', async ({ home, window }) => {
  await addApp(home, 'hello', { ...MANIFEST, setup: { onInstall: 'exit 1' } });
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  const review = window.getByRole('dialog', { name: 'Review Hello' });
  await review.getByRole('button', { name: 'Turn on' }).click();
  await expect(review.getByRole('alert')).toContainText('onInstall failed');
  await review.getByRole('button', { name: 'Cancel' }).click();
  await expect(window.getByRole('switch', { name: 'Enable Hello' })).not.toBeChecked();
});

test('a changed command is reviewed again', async ({ home, window }) => {
  await addApp(home, 'hello', MANIFEST);
  const toggle = window.getByRole('switch', { name: 'Enable Hello' });
  const review = window.getByRole('dialog', { name: 'Review Hello' });
  await toggle.click();
  await review.getByRole('button', { name: 'Turn on' }).click();
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();

  await addApp(home, 'hello', { ...MANIFEST, setup: { onEnable: 'echo changed' } });
  await toggle.click();
  await expect(review).toContainText('Changed since your last review');
  await expect(review).toContainText('echo changed');
});

test('an app with a problem says what is wrong', async ({ home, window }) => {
  await addApp(home, 'broken', { name: 'broken' });
  await expect(window.getByRole('switch', { name: 'Enable broken' })).toBeDisabled();
  await window.getByRole('button', { name: 'broken' }).click();
  const problem = window.getByRole('dialog', { name: 'broken has a problem' });
  await expect(problem).toContainText('version: is required');
  await expect(problem.getByRole('button', { name: 'Show in folder' })).toBeVisible();
});

test('deleting a folder asks about its data', async ({ home, window }) => {
  const folder = await addApp(home, 'hello', MANIFEST);
  const data = join(home.dir, '.offtab', 'data', 'hello');
  await mkdir(data, { recursive: true });
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('switch', { name: 'Enable Hello' })).toBeChecked();

  await rm(folder, { recursive: true });
  const question = window.getByRole('dialog', { name: 'Keep the data from hello?' });
  await question.getByRole('button', { name: 'Ask me later' }).click();
  await window.getByRole('link', { name: 'Settings' }).click();
  await window.getByRole('link', { name: 'Manage apps' }).click();
  await expect(window.getByRole('heading', { name: 'No apps yet' })).toBeVisible();
  await expect(question).toBeHidden();
  expect((await stat(data)).isDirectory()).toBe(true);

  await window.reload();
  await question.getByRole('button', { name: 'Delete data' }).click();
  await expect(question).toBeHidden();
  await expect(stat(data)).rejects.toThrow();
  expect(await savedAppsIn(home)).toEqual({});
});

test('a damaged list of apps is explained', async ({ home, launchApp }) => {
  await writeFile(join(home.dir, '.offtab', 'apps.json'), '{ broken');
  const window = await (await launchApp()).firstWindow();
  await expect(window.getByRole('status')).toContainText('app list was damaged');
});

test('Open apps folder and Rescan work', async ({ app, home, window }) => {
  await app.evaluate(({ shell }) => {
    shell.openPath = (path) => {
      Object.assign(globalThis, { openedPath: path });
      return Promise.resolve('');
    };
  });
  await window.getByRole('button', { name: 'Open apps folder' }).first().click();
  await expect
    .poll(() => app.evaluate(() => (globalThis as { openedPath?: string }).openedPath))
    .toBe(join(home.dir, 'offtab-apps'));

  await addApp(home, 'hello', MANIFEST);
  await window.getByRole('button', { name: 'Rescan' }).click();
  await expect(window.getByRole('switch', { name: 'Enable Hello' })).toBeVisible();
});
