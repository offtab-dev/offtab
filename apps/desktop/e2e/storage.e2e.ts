import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import type * as offtab from 'offtab';
import { expect, quit, test } from './fixtures';
import { sidebarLink } from './links';

/** The SDK gives pages the same functions as the Node client. */
type AppStorage = Pick<typeof offtab, 'getAppConfig' | 'getData' | 'setAppConfig' | 'setData'>;

const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  ui: { entry: 'ui/index.js', pages: [{ route: '/', label: 'Hello' }] },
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

test("an app's page and backend share its config and data", async ({ home, launchApp }) => {
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await copyFile(join(import.meta.dirname, 'apps/shares-storage.js'), join(folder, 'ui/index.js'));
  await copyFile(
    join(import.meta.dirname, 'backends/shares-storage.ts'),
    join(folder, 'server.ts'),
  );
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));

  const app = await launchApp();
  const window = await app.firstWindow();
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await expect(window.getByRole('listitem').getByTitle('Backend running')).toBeVisible({
    timeout: 15_000,
  });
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
