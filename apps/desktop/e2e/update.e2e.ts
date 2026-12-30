import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication } from '@playwright/test';
import { addBackendApp, turnOnBackendApp } from './backend-app';
import { isRunning } from './backends/started';
import { quit } from './fixtures';
import { installOldOfftab, OLD_MAC_PROGRAM, readStartedVersions, RELEASE_DIR } from './old-offtab';
import { APP_DIR, createTestHome } from './test-home';
import { serveRelease } from './update-feed';

const UPDATE_TIMEOUT_MS = 120_000;
const isMac = process.platform === 'darwin';

const launch = (
  executablePath: string,
  env: Record<string, string>,
  args: readonly string[] = [],
): Promise<ElectronApplication> =>
  electron.launch({ executablePath, env, args: [...args], chromiumSandbox: true });

const readVersion = async (): Promise<string> => {
  const text = await readFile(join(APP_DIR, 'package.json'), 'utf8');
  return (JSON.parse(text) as { version: string }).version;
};

let stopServing: () => void;

// These need a packaged release in `dist`, and an older one from `old-version.yml`.
test.skip(!process.env.OFFTAB_TEST_UPDATE, 'Only the release workflow makes both versions.');

test.beforeEach(async () => {
  stopServing = await serveRelease(RELEASE_DIR);
});

test.afterEach(() => {
  stopServing();
});

test('an older Offtab stops its apps, updates and opens again', async () => {
  test.skip(isMac, 'macOS only lets signed apps update themselves.');
  test.setTimeout(UPDATE_TIMEOUT_MS * 2);
  const old = await installOldOfftab();
  try {
    const app = await addBackendApp(old.homeDir);
    const window = await (await launch(old.program, old.env)).firstWindow();
    await turnOnBackendApp(window);
    const before = await app.waitForStart();

    await window
      .getByRole('button', { name: 'Restart to update' })
      .click({ timeout: UPDATE_TIMEOUT_MS });
    await expect
      .poll(() => readStartedVersions(old.homeDir), { timeout: UPDATE_TIMEOUT_MS })
      .toEqual(['0.0.0-old', await readVersion()]);
    expect(before.filter(isRunning)).toEqual([]);
    await app.waitForStart(before[0]);
  } finally {
    await old.remove();
  }
});

test('a Mac offers the download instead', async () => {
  test.skip(!isMac, 'Other systems update themselves.');
  const home = await createTestHome();
  const app = await launch(OLD_MAC_PROGRAM, home.env, [home.userDataArg]);
  const window = await app.firstWindow();
  await expect(window.getByRole('button', { name: 'Download update' })).toBeVisible();
  await quit(app);
  await home.remove();
});
