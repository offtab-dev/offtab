import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const APP_DIR = resolve(import.meta.dirname, '..');
/** Code for the apps that tests install. */
export const TEST_APPS_DIR = join(import.meta.dirname, 'apps');

export interface TestHome {
  readonly dir: string;
  /** Environment that points Offtab at this home instead of the real one. */
  readonly env: Record<string, string>;
  /** Electron profile inside the test home, so tests don't clash with a running Offtab. */
  readonly userDataArg: string;
  readonly remove: () => Promise<void>;
}

/**
 * Adds an empty apps directory, so Offtab skips the welcome screen. The tray hint is marked as shown,
 * so machines without a tray (CI) don't get a dialog when a test closes the window.
 */
export const prepareHome = async (dir: string): Promise<void> => {
  await mkdir(join(dir, '.offtab'));
  const appsDirectory = join(dir, 'offtab-apps');
  await mkdir(appsDirectory);
  await writeFile(join(dir, '.offtab', 'config.json'), JSON.stringify({ appsDirectory }));
  await writeFile(join(dir, '.offtab', 'state.json'), JSON.stringify({ hasShownTrayHint: true }));
};

/** A throwaway home folder, ready for Offtab. */
export const createTestHome = async (): Promise<TestHome> => {
  const dir = await mkdtemp(join(tmpdir(), 'offtab-e2e-'));
  await prepareHome(dir);

  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] =>
        entry[1] !== undefined && entry[0] !== 'ELECTRON_RENDERER_URL',
    ),
  );
  return {
    dir,
    env: { ...env, HOME: dir, USERPROFILE: dir },
    userDataArg: `--user-data-dir=${join(dir, 'electron')}`,
    // A killed Electron's helpers can still be writing here.
    remove: () => rm(dir, { recursive: true, force: true, maxRetries: 5 }),
  };
};
