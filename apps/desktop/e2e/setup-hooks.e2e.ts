import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { OfftabApi } from '../src/preload';
import { expect, test } from './fixtures';
import { TEST_APPS_DIR } from './test-home';

test("enabling a reviewed app runs its hooks with Offtab's node command", async ({
  home,
  window,
}) => {
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(folder);
  await copyFile(join(TEST_APPS_DIR, 'setup.cjs'), join(folder, 'setup.cjs'));
  const manifest = {
    name: 'hello',
    version: '1.0.0',
    displayName: 'Hello',
    description: 'Hi.',
    setup: { onInstall: 'node setup.cjs installed', onEnable: 'node setup.cjs enabled' },
  };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));

  const states = await window.evaluate(async () => {
    const { offtab } = globalThis as unknown as { offtab: OfftabApi };
    const approval = await offtab.invoke('apps.getReview', { name: 'hello' });
    await offtab.invoke('apps.enable', { name: 'hello', approval });
    const { apps } = await offtab.invoke('apps.list');
    return apps.map(({ state }) => state);
  });
  expect(states).toEqual(['enabled']);

  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', 'hello.log'), 'utf8');
  expect(log).toMatch(/installed true[\s\S]*enabled true/);
});
