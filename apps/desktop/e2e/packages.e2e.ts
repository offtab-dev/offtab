import { cp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';
import { makeNpmTestApp } from './npm-test-app';
import { TEST_APPS_DIR } from './test-home';

const WORKSHOP = join(TEST_APPS_DIR, 'workshop');
const PACKAGE = 'old-clicks';

test('a page uses a package that Offtab installed', async ({ home, window }) => {
  const folder = join(home.dir, 'offtab-apps', 'workshop');
  await cp(WORKSHOP, folder, { recursive: true });
  const { app, packages, registry, close } = await makeNpmTestApp(folder);
  try {
    await registry.publish({ name: PACKAGE, folder: join(WORKSHOP, 'packages', PACKAGE) });
    const dependencies = { [PACKAGE]: '1.0.0' };
    await writeFile(join(folder, 'package.json'), JSON.stringify({ dependencies }));
    await packages.install(app);
  } finally {
    await close();
  }

  await window.getByRole('switch', { name: 'Enable Workshop' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Workshop').click();
  await expect(window.getByRole('main')).toContainText('Clicks: 7');
});
