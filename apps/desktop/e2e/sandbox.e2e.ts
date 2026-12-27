import { copyFile, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import type { TestHome } from './test-home';

const WARNING = "Offtab can't hide your saved credentials from this app on this computer.";
/** What a program finds in a hidden folder. */
const HIDDEN = process.platform === 'darwin' ? '[EPERM]' : '[]';
const READY = { timeout: 15_000 };

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Looks for secrets.',
  setup: { onInstall: 'node look.ts hook' },
  backend: { entryPoint: 'look.ts' },
};

const installApp = async (home: TestHome): Promise<void> => {
  const app = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(app);
  await copyFile(join(import.meta.dirname, 'backends/looks-for-secrets.ts'), join(app, 'look.ts'));
  await writeFile(join(app, 'app.json'), JSON.stringify(MANIFEST));
  for (const folder of ['.gnupg', '.ssh', '.offtab/secrets']) {
    await mkdir(join(home.dir, folder), { recursive: true });
    await writeFile(join(home.dir, folder, 'key'), 'private');
  }
};

/** Turns the app on, and opens its page in Manage apps once its backend is ready. */
const turnOn = async (window: Page): Promise<void> => {
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await openDetails(window, 'Hello');
  await expect(window.getByText('Running', { exact: true })).toBeVisible(READY);
};

const readLog = (home: TestHome): Promise<string> =>
  readFile(join(home.dir, '.offtab', 'logs', 'apps', 'hello.log'), 'utf8');

test("hides credentials from an app's hooks and backend", async ({ home, window }) => {
  test.skip(process.platform === 'win32', "There's no sandbox on Windows");
  await installApp(home);
  await turnOn(window);
  const log = await readLog(home);
  for (const label of ['hook', 'backend']) {
    expect(log).toContain(`${label} sees .gnupg: ${HIDDEN}`);
    expect(log).toContain(`${label} sees .offtab/secrets: ${HIDDEN}`);
    expect(log).toContain(`${label} sees .ssh: [key]`);
  }
  await expect(window.getByText(WARNING)).toBeHidden();
});

test('the strict level hides more, once a program starts again', async ({ home, window }) => {
  test.skip(process.platform === 'win32', "There's no sandbox on Windows");
  await installApp(home);
  await turnOn(window);
  expect(await readLog(home)).toContain('backend sees .ssh: [key]');

  await sidebarLink(window, 'Settings').click();
  const setting = window.getByLabel('Sandbox');
  await expect(setting).toHaveValue('auto');
  await setting.selectOption('Strict');
  await expect(window.getByText('Programs that are running keep the old level.')).toBeVisible();
  await openDetails(window, 'Hello');
  await window.getByRole('button', { name: 'Restart' }).click();
  await expect.poll(() => readLog(home), READY).toContain(`backend sees .ssh: ${HIDDEN}`);

  await sidebarLink(window, 'Settings').click();
  await expect(setting).toHaveValue('strict');
});

test('without a sandbox, the app still works and its page has a warning', async ({
  home,
  launchApp,
}) => {
  if (process.platform !== 'win32') {
    const bin = join(home.dir, 'bin');
    await mkdir(bin);
    await symlink('/usr/bin/false', join(bin, 'unshare'));
    await symlink('/usr/bin/false', join(bin, 'sandbox-exec'));
    home.env.PATH = [bin, home.env.PATH ?? ''].join(delimiter);
  }
  await installApp(home);
  const window = await (await launchApp()).firstWindow();
  await turnOn(window);
  await expect(window.getByText(WARNING)).toBeVisible();
  expect(await readLog(home)).toContain('backend sees .gnupg: [key]');

  await sidebarLink(window, 'Settings').click();
  await expect(window.getByLabel('Sandbox')).toBeDisabled();
  await expect(window.getByRole('main')).toContainText('Not available on this computer.');
});
