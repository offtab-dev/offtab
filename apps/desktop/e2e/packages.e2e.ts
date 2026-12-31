import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, quit, test as base } from './fixtures';
import { sidebarLink } from './links';
import { startNpmRegistry } from './npm-registry';
import type { NpmRegistry } from './npm-registry';
import { TEST_APPS_DIR } from './test-home';
import type { TestHome } from './test-home';

const WORKSHOP = join(TEST_APPS_DIR, 'workshop');
const PACKAGE = 'old-clicks';

const test = base.extend<{ registry: NpmRegistry }>({
  registry: async ({ home }, use) => {
    const registry = await startNpmRegistry();
    home.env.OFFTAB_TEST_NPM_URL = registry.url;
    await registry.publish({ name: PACKAGE, folder: join(WORKSHOP, 'packages', PACKAGE) });
    await use(registry);
    await registry.close();
  },
});

test.skip(Boolean(process.env.OFFTAB_PROGRAM), 'A packaged Offtab only uses the real registry.');

const folderIn = (home: TestHome): string => join(home.dir, 'offtab-apps', 'workshop');
const readLog = (home: TestHome): Promise<string> =>
  readFile(join(home.dir, '.offtab/logs/apps/workshop.log'), 'utf8');

const addWorkshop = async (home: TestHome, dependencies: object): Promise<void> => {
  await cp(WORKSHOP, folderIn(home), { recursive: true });
  await writeFile(join(folderIn(home), 'package.json'), JSON.stringify({ dependencies }));
};

const turnOn = async (window: Page): Promise<void> => {
  await window.getByRole('switch', { name: 'Enable Workshop' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
};

const expectPageWorks = async (window: Page): Promise<void> => {
  await sidebarLink(window, 'Workshop').click();
  await expect(window.getByRole('main')).toContainText('Clicks: 7');
};

for (const [tool, nodeChoice] of [
  ['npm', 'automatic'],
  ['pnpm', 'built-in'],
] as const) {
  test(`turning on an app installs its packages with ${tool}`, async ({
    home,
    launchApp,
    registry,
  }) => {
    test.slow();
    const state = { hasShownTrayHint: true, nodeChoice };
    await writeFile(join(home.dir, '.offtab', 'state.json'), JSON.stringify(state));
    await addWorkshop(home, { [PACKAGE]: '1.0.0' });
    const window = await (await launchApp()).firstWindow();
    await turnOn(window);
    await expectPageWorks(window);
    expect(registry.downloads).toEqual([`${PACKAGE}-1.0.0.tgz`]);
    expect(await readLog(home)).toContain(` ${tool}: ok`);
  });
}

test('a failed install says why, and the app stays off', async ({ home, launchApp, registry }) => {
  await registry.publish({ name: 'too-new', daysOld: 1 });
  await addWorkshop(home, { [PACKAGE]: '1.0.0', 'too-new': '1.0.0' });
  const window = await (await launchApp()).firstWindow();
  await turnOn(window);
  await expect(window.getByRole('dialog')).toContainText('3 days old');
  expect(await readdir(folderIn(home))).not.toContain('node_modules');
});

test('packages that changed while Offtab was closed are installed when it opens', async ({
  home,
  launchApp,
  registry,
}) => {
  test.slow();
  await addWorkshop(home, { [PACKAGE]: '1.0.0' });
  const first = await launchApp();
  await turnOn(await first.firstWindow());
  await expectPageWorks(await first.firstWindow());
  await quit(first);

  await registry.publish({ name: 'extra' });
  const dependencies = { [PACKAGE]: '1.0.0', extra: '1.0.0' };
  await writeFile(join(folderIn(home), 'package.json'), JSON.stringify({ dependencies }));
  const window = await (await launchApp()).firstWindow();
  await expect
    .poll(() => readdir(join(folderIn(home), 'node_modules')), { timeout: 20_000 })
    .toContain('extra');
  await expectPageWorks(window);
});
