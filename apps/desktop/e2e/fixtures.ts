import { spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { _electron as electron, expect, test as base } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { collectErrors, logQuitSteps, printCallStacks, printLogs } from './diagnostics';
import { APP_DIR, createTestHome } from './test-home';
import type { TestHome } from './test-home';

/** Keeps tests out of the keyring of whoever runs them. */
const KEYRING_ARGS = process.platform === 'linux' ? ['--password-store=basic'] : [];

/** A packaged Offtab to test, instead of the build in `out`. */
const { OFFTAB_PROGRAM } = process.env;
const PROGRAM = OFFTAB_PROGRAM ? { executablePath: OFFTAB_PROGRAM } : {};
const PROGRAM_ARGS = OFFTAB_PROGRAM ? [] : [APP_DIR];

/** Launches the production build. Playwright turns Chromium's sandbox off on Linux unless asked. */
export const launchOfftab = (home: TestHome): Promise<ElectronApplication> =>
  electron.launch({
    ...PROGRAM,
    args: [...PROGRAM_ARGS, home.userDataArg, ...KEYRING_ARGS],
    env: home.env,
    chromiumSandbox: true,
    // Playwright pretends the theme is light unless told not to.
    colorScheme: null,
  });

const QUIT_TIMEOUT_MS = 20_000;

interface Launched {
  readonly app: ElectronApplication;
  // Recorded at launch: Playwright can't return it after the app has closed.
  readonly child: ChildProcess;
}

const hasExited = ({ exitCode, signalCode }: ChildProcess): boolean =>
  exitCode !== null || signalCode !== null;

const waitForExit = (child: ChildProcess): Promise<boolean> =>
  new Promise((resolve) => {
    if (hasExited(child)) {
      resolve(true);
      return;
    }
    const timer = setTimeout(() => {
      resolve(false);
    }, QUIT_TIMEOUT_MS);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve(true);
    });
  });

/**
 * Kills the app and its helpers. On Linux and macOS, Playwright gives each app its own group. On
 * Windows, `child` is the shell that Playwright starts the app from, so killing only that isn't enough.
 */
export const killTree = (child: ChildProcess): void => {
  const { pid } = child;
  if (pid === undefined) return;
  if (process.platform === 'win32') {
    // Windows can give an exited app's id to another program.
    if (hasExited(child)) return;
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // The whole group has already exited.
  }
};

/** Quits the app, and kills it if it hasn't quit in time. Says whether it quit by itself. */
const quitOrKill = async ({ app, child }: Launched): Promise<boolean> => {
  const closed = app.close();
  const hasQuit = await waitForExit(child);
  if (!hasQuit) printCallStacks(child);
  // Even after it has quit: Playwright also waits for any helper that's still running.
  killTree(child);
  await closed;
  return hasQuit;
};

/** Use this, not `app.close()`, which waits for ever when something doesn't exit. */
export const quit = async (app: ElectronApplication): Promise<void> => {
  await logQuitSteps(app);
  const hasQuit = await quitOrKill({ app, child: app.process() });
  expect(hasQuit, 'Offtab quits by itself').toBe(true);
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
  launchApp: async ({ home }, use, testInfo) => {
    const launched: Launched[] = [];
    const errors: (() => string)[] = [];
    await use(async () => {
      const app = await launchOfftab(home);
      const child = app.process();
      errors.push(collectErrors(child));
      launched.push({ app, child });
      return app;
    });
    if (testInfo.status !== testInfo.expectedStatus) {
      printLogs(home.dir, errors.map((readErrors) => readErrors()).join('\n'));
    }
    await Promise.all(launched.map(quitOrKill));
  },
  app: async ({ launchApp }, use) => {
    await use(await launchApp());
  },
  window: async ({ app }, use) => {
    await use(await app.firstWindow());
  },
});

export { expect };
