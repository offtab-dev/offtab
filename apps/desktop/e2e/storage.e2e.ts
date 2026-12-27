import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ElectronApplication, Page } from '@playwright/test';
import type * as offtab from 'offtab';
import type { OfftabApi } from '../src/preload';
import { expect, quit, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import type { TestHome } from './test-home';

/** The SDK gives pages the same functions as the Node client. */
type AppStorage = Pick<typeof offtab, 'getAppConfig' | 'getData' | 'setAppConfig' | 'setData'>;

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  permissions: { storage: true, secrets: true },
  ui: {
    entry: 'ui/index.js',
    pages: [
      { route: '/', label: 'Hello' },
      { route: '/settings', label: 'Options', entryPoint: 'ui/settings.js', settings: true },
    ],
  },
  backend: { entryPoint: 'server.ts' },
  setup: {
    configSchema: {
      type: 'object',
      properties: {
        team: { type: 'string', default: 'Everton' },
        minutes: { type: 'integer', default: 10 },
      },
    },
  },
};

const openPage = async (window: Page): Promise<void> => {
  await sidebarLink(window, 'Hello').click();
  await expect(window.getByRole('main')).toHaveText('Ready');
};

const askBackend = (window: Page, method = 'GET'): Promise<unknown> =>
  window.evaluate(async (init) => (await fetch('offtab://apps/hello/api/saved', init)).json(), {
    method,
  });

const storageIn = (window: Page) => ({
  read: () =>
    window.evaluate(async () => {
      const { testStorage } = globalThis as unknown as { testStorage: AppStorage };
      return [await testStorage.getAppConfig(), await testStorage.getData('from')];
    }),
  saveConfig: (config: Record<string, unknown>) =>
    window.evaluate(async (each) => {
      const { testStorage } = globalThis as unknown as { testStorage: AppStorage };
      await testStorage.setAppConfig({ ...each, dropped: undefined });
    }, config),
  saveData: (value: string) =>
    window.evaluate(async (each) => {
      const { testStorage } = globalThis as unknown as { testStorage: AppStorage };
      await testStorage.setData('from', each);
    }, value),
});

const installApp = async (home: TestHome): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await copyFile(join(import.meta.dirname, 'apps/shares-storage.js'), join(folder, 'ui/index.js'));
  await copyFile(join(import.meta.dirname, 'apps/settings.js'), join(folder, 'ui/settings.js'));
  await copyFile(
    join(import.meta.dirname, 'backends/shares-storage.ts'),
    join(folder, 'server.ts'),
  );
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
};

const waitForBackend = (window: Page): Promise<void> =>
  expect(window.getByRole('listitem').getByTitle('Backend running')).toBeVisible({
    timeout: 15_000,
  });

const turnOn = async (window: Page): Promise<void> => {
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await waitForBackend(window);
};

test("an app's page and backend share its config and data", async ({ home, launchApp }) => {
  await installApp(home);
  const app = await launchApp();
  const window = await app.firstWindow();
  await turnOn(window);
  await openPage(window);
  const storage = storageIn(window);
  expect(await storage.read()).toEqual([{ team: 'Everton', minutes: 10 }, null]);

  await storage.saveConfig({ minutes: 5 });
  await storage.saveData('page');
  expect(await askBackend(window)).toEqual([{ team: 'Everton', minutes: 5 }, 'page']);
  const changed = [{ team: 'Leeds', minutes: 10 }, 'backend'];
  expect(await askBackend(window, 'POST')).toEqual(changed);
  expect(await storage.read()).toEqual(changed);

  await expect(storage.saveConfig({ minutes: 'five' })).rejects.toThrow(
    'INVALID_CONFIG: minutes: must be a number',
  );
  await quit(app);

  const reopened = await (await launchApp()).firstWindow();
  await openPage(reopened);
  expect(await storageIn(reopened).read()).toEqual(changed);
});

test('without the permission, neither the page nor the backend can use its data', async ({
  home,
  window,
}) => {
  await installApp(home);
  await turnOn(window);
  await openPage(window);
  const page = storageIn(window);
  await page.saveData('page');
  expect(await askBackend(window)).toMatchObject([{ team: 'Everton' }, 'page']);

  await openDetails(window, 'Hello');
  const permission = window.getByRole('switch', { name: 'Save data on this computer' });
  await permission.click();
  await expect(permission).not.toBeChecked();
  const refusal = 'PERMISSION_DENIED: The user turned off this app\'s "storage" permission.';
  await expect(page.read()).rejects.toThrow(refusal);
  await expect(page.saveData('later')).rejects.toThrow(refusal);
  expect(await askBackend(window)).toBe('PERMISSION_DENIED');

  await permission.click();
  await expect(permission).toBeChecked();
  expect(await askBackend(window)).toMatchObject([{ team: 'Everton' }, 'page']);
});

const notifyFrom = (window: Page): Promise<void> =>
  window.evaluate(async () => {
    const { offtab: api } = globalThis as unknown as { offtab: OfftabApi };
    const notification = { app: 'hello', title: 'Goal', body: '', target: null };
    await api.invoke('notifications.send', notification);
  });

test('an app that asks for more keeps what it had until the user approves', async ({
  home,
  window,
}) => {
  await installApp(home);
  await turnOn(window);
  await window.getByRole('button', { name: 'Notifications' }).click();
  await window.getByRole('switch', { name: 'Do not disturb' }).click();
  await window.keyboard.press('Escape');
  await openPage(window);
  const page = storageIn(window);
  await openDetails(window, 'Hello');
  const main = window.getByRole('main');
  const review = main.getByRole('button', { name: 'Review permissions' });
  await expect(main.getByText('Folder', { exact: true })).toBeVisible();
  await expect(review).toBeHidden();

  const permissions = { ...MANIFEST.permissions, notifications: true };
  const manifest = JSON.stringify({ ...MANIFEST, permissions });
  await writeFile(join(home.dir, 'offtab-apps', 'hello', 'app.json'), manifest);
  await expect(review).toBeVisible();
  await expect(main).not.toContainText('Send you notifications');
  await page.saveData('kept');
  expect(await askBackend(window)).toMatchObject([{}, 'kept']);
  await expect(notifyFrom(window)).rejects.toThrow('hasn\'t agreed to "notifications" yet');

  await review.click();
  const dialog = window.getByRole('dialog', { name: 'Review Hello' });
  await expect(dialog).toContainText('Send you notifications');
  await dialog.getByRole('button', { name: 'Approve' }).click();
  await expect(dialog).toBeHidden();
  await expect(review).toBeHidden();
  await expect(main.getByRole('switch', { name: 'Send you notifications' })).toBeChecked();
  await notifyFrom(window);
});

interface PageSecrets {
  readonly hasSecret: (key: string) => Promise<boolean>;
  readonly setSecret: (key: string, value: string) => Promise<void>;
}

const saveSecret = (window: Page, value: string): Promise<boolean[]> =>
  window.evaluate(async (each) => {
    const { testStorage } = globalThis as unknown as { testStorage: PageSecrets };
    const before = await testStorage.hasSecret('token');
    await testStorage.setSecret('token', each);
    return [before, await testStorage.hasSecret('token')];
  }, value);

/** Records Offtab's own dialogs instead of showing them. */
const recordDialogs = (app: ElectronApplication): Promise<void> =>
  app.evaluate(({ dialog }) => {
    const messages: string[] = [];
    Object.assign(globalThis, { dialogMessages: messages });
    const record = ({ message }: { readonly message: string }) => {
      messages.push(message);
      return Promise.resolve({ response: 0, checkboxChecked: false });
    };
    dialog.showMessageBox = record as typeof dialog.showMessageBox;
  });

const dialogMessages = (app: ElectronApplication): Promise<string[]> =>
  app.evaluate(() => (globalThis as unknown as { dialogMessages: string[] }).dialogMessages);

test("an app's backend can read a secret that its page saved", async ({ home, launchApp }) => {
  await installApp(home);
  const app = await launchApp();
  await recordDialogs(app);
  const window = await app.firstWindow();
  await turnOn(window);
  await openPage(window);

  const readInBackend = (page: Page): Promise<string> =>
    page.evaluate(async () => (await fetch('offtab://apps/hello/api/secret')).text());
  expect(await saveSecret(window, 'ghp_123')).toEqual([false, true]);
  expect(await saveSecret(window, 'ghp_456')).toEqual([true, true]);
  expect(await readInBackend(window)).toBe('ghp_456');
  const file = await readFile(join(home.dir, '.offtab', 'secrets', 'hello.json'), 'utf8');
  expect(file).not.toContain('ghp_');

  // Tests run without a keyring on Linux, which is the only place it can be missing.
  const warnings = process.platform === 'linux' ? ['Secrets are only weakly protected'] : [];
  expect(await dialogMessages(app)).toEqual(warnings);
  await quit(app);

  const reopened = await launchApp();
  await recordDialogs(reopened);
  const page = await reopened.firstWindow();
  await waitForBackend(page);
  expect(await readInBackend(page)).toBe('ghp_456');
  await openPage(page);
  await saveSecret(page, 'ghp_789');
  expect(await dialogMessages(reopened)).toEqual([]);
});

test("an app's Settings page opens from Manage apps, and its fields save", async ({
  app,
  home,
  window,
}) => {
  await recordDialogs(app);
  await installApp(home);
  await openDetails(window, 'Hello');
  const main = window.getByRole('main');
  const link = main.getByRole('link', { name: "Open Hello's settings" });
  await expect(main.getByText('Folder', { exact: true })).toBeVisible();
  await expect(link).toBeHidden();
  await sidebarLink(window, 'Manage apps').click();
  await turnOn(window);
  await openDetails(window, 'Hello');
  await link.click();
  await expect(window).toHaveURL(/#\/apps\/hello\/settings$/);

  const minutes = main.getByLabel('Minutes');
  await minutes.fill('1');
  await expect(main).toContainText('Saved as 10');
  await minutes.press('Enter');
  await expect(minutes).toHaveAttribute('aria-invalid', 'true');
  await expect(main).not.toContainText('Saved as');
  await minutes.fill('15');
  await minutes.blur();
  await expect(main).toContainText('Saved as 15');

  const token = main.getByLabel('Token');
  const readInBackend = (): Promise<string> =>
    window.evaluate(async () => (await fetch('offtab://apps/hello/api/secret')).text());
  await token.fill('ghp_123');
  await token.press('Enter');
  await expect(main).toContainText('Saved');
  await expect(token).toBeHidden();
  expect(await readInBackend()).toBe('ghp_123');
  await main.getByRole('button', { name: 'Replace' }).click();
  await expect(token).toHaveValue('');
  await token.fill('ghp_456');
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(token).toBeHidden();
  expect(await readInBackend()).toBe('ghp_456');
  await main.getByRole('button', { name: 'Remove' }).click();
  await expect(token).toBeVisible();
  expect(await readInBackend()).toBe('');
});
