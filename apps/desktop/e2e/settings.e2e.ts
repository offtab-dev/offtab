import { copyFile, mkdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ElectronApplication, Page } from '@playwright/test';
import { expect, quit, test } from './fixtures';
import { sidebarLink } from './links';
import { readSaved } from './matchday';
import { TEST_APPS_DIR } from './test-home';

const MS_PER_DAY = 86_400_000;

const openSettings = async (window: Page): Promise<void> => {
  await sidebarLink(window, 'Settings').click();
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Settings');
};

const backgroundOf = (app: ElectronApplication): Promise<string | undefined> =>
  app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]?.getBackgroundColor().toLowerCase(),
  );

test('the theme changes straight away, and stays after a restart', async ({ launchApp }) => {
  // Two launches and quits, which take a while on CI's macOS runners.
  test.slow();
  const first = await launchApp();
  const window = await first.firstWindow();
  const page = window.locator('html');
  await openSettings(window);
  await expect(page).toHaveClass(/dark/);
  await expect(window.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await window.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page).not.toHaveClass(/dark/);
  await expect.poll(() => backgroundOf(first)).toBe('#e9ebf2');
  await quit(first);

  const second = await launchApp();
  const reopened = await second.firstWindow();
  await openSettings(reopened);
  await expect(reopened.locator('html')).not.toHaveClass(/dark/);
  expect(await backgroundOf(second)).toBe('#e9ebf2');
});

test("System follows the computer's theme", async ({ app, window }) => {
  await openSettings(window);
  await window.getByRole('button', { name: 'System' }).click();
  await expect
    .poll(() => app.evaluate(({ nativeTheme }) => nativeTheme.themeSource))
    .toBe('system');

  await window.emulateMedia({ colorScheme: 'light' });
  await expect(window.locator('html')).not.toHaveClass(/dark/);
  await window.emulateMedia({ colorScheme: 'dark' });
  await expect(window.locator('html')).toHaveClass(/dark/);
});

test('the sidebar and notification settings apply, and stay after a reload', async ({
  home,
  launchApp,
}) => {
  const old = { app: 'hello', body: '', target: null, isRead: true };
  const sent = (title: string, daysAgo: number) => {
    return { ...old, id: title, title, createdAt: Date.now() - daysAgo * MS_PER_DAY };
  };
  const saved = JSON.stringify([sent('Older', 10), sent('Newer', 5)]);
  await writeFile(join(home.dir, '.offtab', 'notifications.json'), saved);
  const window = await (await launchApp()).firstWindow();
  await openSettings(window);
  const main = window.getByRole('main');

  await main.getByLabel('Sidebar').selectOption('Collapsed');
  await expect(window.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await main.getByRole('switch', { name: 'Do not disturb' }).click();
  await main.getByLabel('Maximum kept').selectOption('500');
  expect(await readSaved(home)).toHaveLength(2);
  await main.getByLabel('Keep history for').selectOption('7 days');
  await expect.poll(() => readSaved(home)).toMatchObject([{ title: 'Newer' }]);

  await window.reload();
  await expect(main.getByLabel('Sidebar')).toHaveValue('collapsed');
  await expect(main.getByRole('switch', { name: 'Do not disturb' })).toBeChecked();
  await expect(main.getByLabel('Maximum kept')).toHaveValue('500');
  await expect(main.getByLabel('Keep history for')).toHaveValue('7');
});

const addApp = async (directory: string, name: string): Promise<void> => {
  const folder = join(directory, name);
  await mkdir(folder, { recursive: true });
  await copyFile(join(TEST_APPS_DIR, 'setup.cjs'), join(folder, 'setup.cjs'));
  const manifest = {
    name,
    version: '1.0.0',
    displayName: name,
    description: 'Hi.',
    setup: { onUninstall: 'node setup.cjs uninstalled' },
  };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
};

const turnOn = async (window: Page, name: string): Promise<void> => {
  await window.getByRole('switch', { name: `Enable ${name}` }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('switch', { name: `Enable ${name}` })).toBeChecked();
};

const chooseNext = (app: ElectronApplication, path: string): Promise<void> =>
  app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, path);

test('changing the apps directory keeps shared apps on, and forgets the rest but not their data', async ({
  app,
  home,
  window,
}) => {
  const [oldDirectory, newDirectory] = [join(home.dir, 'offtab-apps'), join(home.dir, 'moved')];
  await addApp(oldDirectory, 'stays');
  await addApp(oldDirectory, 'leaves');
  await addApp(newDirectory, 'stays');
  await addApp(newDirectory, 'arrives');
  await turnOn(window, 'stays');
  await turnOn(window, 'leaves');
  const data = join(home.dir, '.offtab', 'data', 'leaves');
  await mkdir(data, { recursive: true });

  await openSettings(window);
  const main = window.getByRole('main');
  await expect(main).toContainText(join('~', 'offtab-apps'));
  const file = join(home.dir, 'notes.txt');
  await writeFile(file, '');
  await chooseNext(app, file);
  await main.getByRole('button', { name: 'Change…' }).click();
  await expect(main.getByRole('alert')).toContainText('Choose a folder.');

  await chooseNext(app, newDirectory);
  await main.getByRole('button', { name: 'Change…' }).click();
  await expect(main).toContainText(join('~', 'moved'));
  await expect(main.getByRole('alert')).toBeHidden();

  await sidebarLink(window, 'Manage apps').click();
  await expect(window.getByRole('switch', { name: 'Enable stays' })).toBeChecked();
  await expect(window.getByRole('switch', { name: 'Enable arrives' })).not.toBeChecked();
  await expect(window.getByRole('switch')).toHaveCount(2);
  await expect(window.getByRole('dialog')).toBeHidden();

  expect((await stat(data)).isDirectory()).toBe(true);
  const logs = join(home.dir, '.offtab', 'logs', 'apps');
  expect(await readFile(join(logs, 'leaves.log'), 'utf8')).toContain('uninstalled true');
  await expect(stat(join(logs, 'stays.log'))).rejects.toThrow();
});

test('the folders open', async ({ app, home, window }) => {
  await app.evaluate(({ shell }) => {
    const opened: string[] = [];
    Object.assign(globalThis, { opened });
    shell.openPath = (path) => {
      opened.push(path);
      return Promise.resolve('');
    };
  });
  await openSettings(window);
  await window.getByRole('button', { name: 'Open apps directory' }).click();
  await window.getByRole('button', { name: 'Open data folder' }).click();
  await expect
    .poll(() => app.evaluate(() => (globalThis as unknown as { opened: string[] }).opened))
    .toEqual([join(home.dir, 'offtab-apps'), join(home.dir, '.offtab')]);
});

test('About shows the version, and no updates for an Offtab that is not installed', async ({
  app,
  window,
}) => {
  await openSettings(window);
  const version = await app.evaluate(({ app: offtab }) => offtab.getVersion());
  await expect(window.getByText(`Offtab ${version}`)).toBeVisible();
  await expect(window.getByRole('button', { name: 'Check for updates' })).toHaveCount(0);
});

test('the Node for apps can be chosen, and stays after a restart', async ({ home, launchApp }) => {
  test.skip(process.platform === 'win32', "nvm for Windows isn't a shell command.");
  test.slow();
  home.env.NVM_DIR = join(import.meta.dirname, 'fake-nvm');
  home.env.OFFTAB_TEST_NODE = process.execPath;
  const first = await launchApp();
  const window = await first.firstWindow();
  await openSettings(window);
  const main = window.getByRole('main');
  const choice = main.getByLabel('Node', { exact: true });
  const { node } = process.versions;
  await expect(main).toContainText(`Node ${node} from nvm`);

  await choice.selectOption('Built-in');
  await expect(main).toContainText('Built-in Node 24');
  await expect(main).toContainText('Programs that are running keep the old one.');

  const notNode = join(home.dir, 'notes.txt');
  await writeFile(notNode, '');
  await chooseNext(first, notNode);
  await choice.selectOption('Choose a file…');
  await expect(main.getByRole('alert')).toContainText("That file isn't Node");
  await expect(choice).toHaveValue('built-in');

  const file = join(home.dir, 'my-node');
  await symlink(process.execPath, file);
  await chooseNext(first, file);
  await choice.selectOption('Choose a file…');
  await expect(choice).toHaveValue('file');
  await expect(main).toContainText(`Node ${node} at `);
  await quit(first);

  await rm(file);
  const reopened = await (await launchApp()).firstWindow();
  await openSettings(reopened);
  await expect(reopened.getByLabel('Node', { exact: true })).toHaveValue('file');
  await expect(reopened.getByRole('main')).toContainText("The chosen file can't be used.");
});
