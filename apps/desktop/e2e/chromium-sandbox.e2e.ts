import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { _electron as electron } from '@playwright/test';
import { expect, killTree, test } from './fixtures';
import { APP_DIR } from './test-home';

test("offtab opens no window without Chromium's sandbox", async ({ home }) => {
  const app = await electron.launch({
    args: [APP_DIR, home.userDataArg, '--no-sandbox'],
    env: home.env,
  });
  const log = join(home.dir, '.offtab', 'logs', 'main.log');
  await expect(async () => {
    expect(await readFile(log, 'utf8')).toContain("won't start without Chromium's sandbox");
  }).toPass();
  expect(app.windows()).toEqual([]);
  // It's still showing its message, which nobody will answer here.
  killTree(app.process());
});
