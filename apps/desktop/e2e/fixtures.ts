import { _electron as electron, test as base } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { APP_DIR, createTestHome } from './test-home';
import type { TestHome } from './test-home';

/** Launches the production build. Playwright turns Chromium's sandbox off on Linux unless asked. */
export const launchOfftab = (home: TestHome): Promise<ElectronApplication> =>
  electron.launch({ args: [APP_DIR, home.userDataArg], env: home.env, chromiumSandbox: true });

interface OfftabFixtures {
  readonly home: TestHome;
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
  app: async ({ home }, use) => {
    const app = await launchOfftab(home);
    await use(app);
    await app.close();
  },
  window: async ({ app }, use) => {
    await use(await app.firstWindow());
  },
});

export { expect } from '@playwright/test';
