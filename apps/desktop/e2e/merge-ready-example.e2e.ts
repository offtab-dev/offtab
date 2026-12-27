import { cp, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { expect, test } from './fixtures';
import { APP_DIR } from './test-home';

const SOURCE = join(APP_DIR, '../../examples/merge-ready');

test("merge-ready's backend waits for a token, and only answers Offtab", async ({
  home,
  window,
}) => {
  await cp(SOURCE, join(home.dir, 'offtab-apps', 'merge-ready'), {
    recursive: true,
    filter: (path) => basename(path) !== 'node_modules',
  });
  await window.getByRole('switch', { name: 'Enable Merge Ready' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const running = window.getByRole('listitem').getByTitle('Backend running');
  await expect(running).toBeVisible({ timeout: 15_000 });

  const ask = (path: string, method: string) =>
    window.evaluate(
      async (request) => {
        const response = await fetch(request.url, { method: request.method });
        return await response.json();
      },
      { url: `offtab://apps/merge-ready/api/${path}`, method },
    );
  expect(await ask('check', 'POST')).toBeNull();
  expect(await ask('pull-requests', 'GET')).toMatchObject({ hasToken: false, problem: null });

  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', 'merge-ready.log'), 'utf8');
  expect(log).not.toContain("Couldn't check");
  const [, port = ''] = /ready on port (\d+)/.exec(log) ?? [];
  const url = `http://127.0.0.1:${port}`;
  expect((await fetch(`${url}/health`)).status).toBe(200);
  expect((await fetch(`${url}/api/pull-requests`)).status).toBe(401);
});
