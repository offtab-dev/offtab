import { _electron as electron, test as base } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { APP_DIR, createTestHome } from './test-home';

interface OfftabFixtures {
  readonly app: ElectronApplication;
  readonly window: Page;
}

/** Launches the production build with its own home folder, and quits it after each test. */
export const test = base.extend<OfftabFixtures>({
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their first argument.
  app: async ({}, use) => {
    const home = await createTestHome();
    // Playwright turns Chromium's sandbox off on Linux unless asked; test the app as users run it.
    const app = await electron.launch({
      args: [APP_DIR, home.userDataArg],
      env: home.env,
      chromiumSandbox: true,
    });
    await use(app);
    await app.close();
    await home.remove();
  },
  window: async ({ app }, use) => {
    await use(await app.firstWindow());
  },
});

export { expect } from '@playwright/test';
