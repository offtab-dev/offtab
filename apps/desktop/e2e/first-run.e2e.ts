import { readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, quit, test } from './fixtures';
import type { TestHome } from './test-home';

const appsFolderOf = (home: TestHome) => join(home.dir, 'offtab-apps');

const forgetAppsDirectory = async (home: TestHome): Promise<void> => {
  await rm(join(home.dir, '.offtab', 'config.json'));
  await rm(appsFolderOf(home), { recursive: true });
};

test('first launch asks for the apps directory, creates it and remembers it', async ({
  home,
  launchApp,
}) => {
  // Two launches and quits, which take a while on CI's macOS runners.
  test.slow();
  await forgetAppsDirectory(home);
  const first = await launchApp();
  const window = await first.firstWindow();
  const heading = window.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('Welcome to Offtab');
  await expect(window.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
  await expect(window.getByLabel('Apps directory')).toHaveValue(join('~', 'offtab-apps'));

  await window.getByRole('button', { name: 'Continue' }).click();
  await expect(heading).toHaveText('Manage apps');
  expect((await stat(appsFolderOf(home))).isDirectory()).toBe(true);
  await quit(first);

  const second = await launchApp();
  const reopened = await second.firstWindow();
  await expect(reopened.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
});

test('a file is refused with a message, and Browse picks another folder', async ({
  home,
  launchApp,
}) => {
  await forgetAppsDirectory(home);
  const file = join(home.dir, 'notes.txt');
  await writeFile(file, '');
  const app = await launchApp();
  const window = await app.firstWindow();

  await window.getByLabel('Apps directory').fill(file);
  await window.getByRole('button', { name: 'Continue' }).click();
  await expect(window.getByRole('alert')).toHaveText(
    'That path is a file, or is inside one. Choose a folder.',
  );

  const chosen = join(home.dir, 'my-apps');
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [path] });
  }, chosen);
  await window.getByRole('button', { name: 'Browse…' }).click();
  await expect(window.getByLabel('Apps directory')).toHaveValue(join('~', 'my-apps'));
  await expect(window.getByRole('alert')).toHaveCount(0);

  await window.getByRole('button', { name: 'Continue' }).click();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
  const config: unknown = JSON.parse(
    await readFile(join(home.dir, '.offtab', 'config.json'), 'utf8'),
  );
  expect(config).toEqual({ appsDirectory: chosen });
});

test('a missing apps directory brings the screen back', async ({ home, launchApp }) => {
  await rm(appsFolderOf(home), { recursive: true });
  const window = await (await launchApp()).firstWindow();
  const heading = window.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('Your apps directory is missing');

  await window.getByRole('button', { name: 'Create it again' }).click();
  await expect(heading).toHaveText('Manage apps');
  expect((await stat(appsFolderOf(home))).isDirectory()).toBe(true);
});
