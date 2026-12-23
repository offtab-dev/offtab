import type { ChildProcess } from 'node:child_process';
import { _electron as electron, test as base } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { APP_DIR, createTestHome } from './test-home';
import type { TestHome } from './test-home';

/** Launches the production build. Playwright turns Chromium's sandbox off on Linux unless asked. */
export const launchOfftab = (home: TestHome): Promise<ElectronApplication> =>
  electron.launch({ args: [APP_DIR, home.userDataArg], env: home.env, chromiumSandbox: true });

const CLOSE_TIMEOUT_MS = 10_000;

interface Launched {
  readonly app: ElectronApplication;
  // Recorded at launch: Playwright can't return it after the app has closed.
  readonly process: ChildProcess;
}

/** Quits the app, and kills it if it hasn't quit in time, so a stuck app can't hang teardown. */
const closeOrKill = async ({ app, process }: Launched): Promise<void> => {
  if (process.exitCode !== null || process.signalCode !== null) return;
  const timeout = new Promise<'timeout'>((resolve) => {
    setTimeout(() => {
      resolve('timeout');
    }, CLOSE_TIMEOUT_MS);
  });
  if ((await Promise.race([app.close(), timeout])) === 'timeout') process.kill('SIGKILL');
};

interface OfftabFixtures {
  readonly home: TestHome;
  /** Starts Offtab with this test's home. Any copy still running is closed after the test. */
  readonly launchApp: () => Promise<ElectronApplication>;
  readonly app: ElectronApplication;
  readonly window: Page;
}

/** Each test gets its own home folder and a running Offtab, which quits afterwards. */
export const test = base.extend<OfftabFixtures>({
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their first argument.
  home: async ({}, use) => {
    const home = await createTestHome();
    await use(home);
    await home.remove();
  },
  launchApp: async ({ home }, use) => {
    const launched: Launched[] = [];
    await use(async () => {
      const app = await launchOfftab(home);
      launched.push({ app, process: app.process() });
      return app;
    });
    await Promise.all(launched.map(closeOrKill));
  },
  app: async ({ launchApp }, use) => {
    await use(await launchApp());
  },
  window: async ({ app }, use) => {
    await use(await app.firstWindow());
  },
});

export { expect } from '@playwright/test';
