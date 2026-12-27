import { cp, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { openedLinks, recordPopups } from './matchday';
import { APP_DIR } from './test-home';
import type { TestHome } from './test-home';

const SOURCE = join(APP_DIR, '../../examples/merge-ready');
const NOT_COPIED = ['node_modules', 'ui'];

const turnOnMergeReady = async (home: TestHome, window: Page): Promise<void> => {
  const folder = join(home.dir, 'offtab-apps', 'merge-ready');
  await cp(SOURCE, folder, {
    recursive: true,
    filter: (path) => !NOT_COPIED.includes(basename(path)),
  });
  // Built here with its own config, so the test never uses an old build.
  await build({ root: SOURCE, logLevel: 'silent', build: { outDir: join(folder, 'ui') } });
  await window.getByRole('switch', { name: 'Enable Merge Ready' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  const running = window.getByRole('listitem').getByTitle('Backend running');
  await expect(running).toBeVisible({ timeout: 15_000 });
};

test('merge-ready asks for a token first, and only answers Offtab', async ({ home, window }) => {
  await turnOnMergeReady(home, window);
  await sidebarLink(window, 'Merge Ready').click();
  const main = window.getByRole('main');
  await expect(main).toContainText('Add your GitHub token');
  await main.getByRole('button', { name: 'Open Settings' }).click();
  await expect(main.getByLabel('Token')).toBeVisible();
  await main.getByLabel('Check every').selectOption('10 minutes');
  await expect(main.getByRole('button', { name: 'Test connection' })).toBeHidden();

  const log = await readFile(join(home.dir, '.offtab', 'logs', 'apps', 'merge-ready.log'), 'utf8');
  expect(log).not.toContain("Couldn't check");
  const [, port = ''] = /ready on port (\d+)/.exec(log) ?? [];
  const url = `http://127.0.0.1:${port}`;
  expect((await fetch(`${url}/health`)).status).toBe(200);
  expect((await fetch(`${url}/api/pull-requests`)).status).toBe(401);
});

const createPullRequest = (number: number, state: string, approvals: number) => ({
  id: `PR_${String(number)}`,
  url: `https://github.com/dev-sam/shop-api/pull/${String(number)}`,
  repository: 'shop-api',
  number,
  title: `Change ${String(number)}`,
  approvals,
  state,
});

/** Answers the page in place of the backend, so nothing goes to GitHub. */
const answerWith = (window: Page, changes: object) =>
  window.evaluate(
    (results) => {
      globalThis.fetch = () => Promise.resolve(Response.json(results));
    },
    {
      hasToken: true,
      login: 'dev-sam',
      checkedAt: Date.now(),
      problem: null,
      pullRequests: [
        createPullRequest(1, 'draft', 0),
        createPullRequest(2, 'checksFailing', 1),
        createPullRequest(3, 'ready', 2),
      ],
      ...changes,
    },
  );

test('merge-ready lists pull requests, and opens them on GitHub', async ({ app, home, window }) => {
  await recordPopups(app);
  await turnOnMergeReady(home, window);
  await answerWith(window, {});
  await sidebarLink(window, 'Merge Ready').click();
  const main = window.getByRole('main');
  await expect(main).toContainText('Signed in as dev-sam');
  await expect(main).toContainText('3 open · 1 ready to merge');
  await expect(main.getByRole('listitem')).toHaveText([
    'Change 3shop-api #3 · 2 approvalsReady to merge',
    'Change 2shop-api #2 · 1 approvalChecks failing',
    'Change 1shop-api #1Draft',
  ]);
  await main.getByRole('link', { name: 'Change 3' }).click();
  await expect.poll(() => openedLinks(app)).toEqual(['https://github.com/dev-sam/shop-api/pull/3']);
});

test("merge-ready's settings test a token, and never show it", async ({ home, window }) => {
  await turnOnMergeReady(home, window);
  await openDetails(window, 'Merge Ready');
  await window.getByRole('link', { name: "Open Merge Ready's settings" }).click();
  const main = window.getByRole('main');
  const problem = "GitHub didn't accept the token.";
  await answerWith(window, { login: null, checkedAt: null, problem });
  await main.getByLabel('Token').fill('made-up-token');
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(main.getByRole('status')).toHaveText(problem);
  expect(await main.innerHTML()).not.toContain('made-up-token');

  await answerWith(window, {});
  await main.getByRole('button', { name: 'Test connection' }).click();
  await expect(main.getByRole('status')).toHaveText('Connected as dev-sam');

  await answerWith(window, { hasToken: false, login: null, checkedAt: null });
  await main.getByRole('button', { name: 'Remove' }).click();
  await expect(main.getByLabel('Token')).toHaveValue('');
  await expect(main.getByRole('button', { name: 'Test connection' })).toBeHidden();
});
