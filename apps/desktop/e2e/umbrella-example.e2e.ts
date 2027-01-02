import { cp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import { APP_DIR } from './test-home';
import { waitForBackend } from './wait-for-backend';

const SOURCE = join(APP_DIR, '../../examples/umbrella');
/** Nothing needs to be installed. */
const NOT_COPIED = [join(SOURCE, 'node_modules'), join(SOURCE, 'ui')];

test('umbrella asks nothing without a town, and only answers Offtab', async ({ home, window }) => {
  await cp(SOURCE, join(home.dir, 'offtab-apps', 'umbrella'), {
    recursive: true,
    filter: (path) => !NOT_COPIED.includes(path),
  });
  await window.getByRole('switch', { name: 'Enable Umbrella' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await waitForBackend(window, 'umbrella');

  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', 'umbrella.log'), 'utf8');
  expect(log).not.toContain("Couldn't check");
  const [, port = ''] = /ready on port (\d+)/.exec(log) ?? [];
  const url = `http://127.0.0.1:${port}`;
  expect((await fetch(`${url}/health`)).status).toBe(200);
  expect((await fetch(`${url}/api/forecast`)).status).toBe(401);
  expect((await fetch(`${url}/api/check`, { method: 'POST' })).status).toBe(401);
});
