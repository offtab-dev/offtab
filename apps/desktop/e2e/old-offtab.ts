import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { APP_DIR, createTestHome, prepareHome } from './test-home';

export const RELEASE_DIR = join(APP_DIR, 'dist');
const OLD_DIR = join(RELEASE_DIR, 'old');
const OLD_NAME = 'Offtab-0.0.0-old';

/** The older Offtab that `old-version.yml` makes, installed. */
export interface OldOfftab {
  readonly program: string;
  readonly homeDir: string;
  readonly env: Record<string, string>;
  /** Stops whichever version is running, and removes the home. */
  readonly remove: () => Promise<void>;
}

const environment = (changes: Readonly<Record<string, string>> = {}): Record<string, string> => {
  const entries = Object.entries({ ...process.env, ...changes });
  // Offtab's profile would go there instead of in the test's home.
  return Object.fromEntries(
    entries.filter(
      (entry): entry is [string, string] =>
        entry[1] !== undefined && entry[0] !== 'XDG_CONFIG_HOME' && entry[0] !== 'XDG_CACHE_HOME',
    ),
  );
};

/** The installer opens the new version with the user's real home, so it must be a throwaway computer. */
const installOnWindows = async (): Promise<OldOfftab> => {
  const homeDir = homedir();
  if (!process.env.CI || existsSync(join(homeDir, '.offtab'))) {
    throw new Error('On Windows this test uses the real home folder, so it only runs on CI.');
  }
  execFileSync(join(OLD_DIR, `${OLD_NAME}-setup.exe`), ['/S']);
  const env = environment();
  await prepareHome(homeDir);
  return {
    program: join(env.LOCALAPPDATA ?? '', 'Programs', 'offtab', 'Offtab.exe'),
    homeDir,
    env,
    remove: () => {
      // Doesn't throw if it isn't running, which would hide why the test failed.
      spawnSync('taskkill', ['/im', 'Offtab.exe', '/t', '/f']);
      return Promise.resolve();
    },
  };
};

/** The process groups of everything that was started from a file in the folder. */
const groupsIn = (folder: string): ReadonlySet<number> => {
  const lines = execFileSync('ps', ['-eo', 'pgid=,args='], { encoding: 'utf8' }).split('\n');
  const own = lines.filter((line) => line.includes(folder));
  return new Set(own.map((line) => Number.parseInt(line, 10)));
};

const installAppImage = async (): Promise<OldOfftab> => {
  const home = await createTestHome();
  const program = join(home.dir, `${OLD_NAME}-x86_64.AppImage`);
  await copyFile(join(OLD_DIR, `${OLD_NAME}-x86_64.AppImage`), program);
  return {
    program,
    homeDir: home.dir,
    env: environment({ HOME: home.dir }),
    remove: async () => {
      for (const group of groupsIn(home.dir)) process.kill(-group, 'SIGKILL');
      await home.remove();
    },
  };
};

export const installOldOfftab = (): Promise<OldOfftab> =>
  process.platform === 'win32' ? installOnWindows() : installAppImage();

const MAC_FOLDER = process.arch === 'arm64' ? 'mac-arm64' : 'mac';
/** Where the older Offtab is on a Mac, which needs no installing. */
export const OLD_MAC_PROGRAM = join(OLD_DIR, MAC_FOLDER, 'Offtab.app/Contents/MacOS/Offtab');

/** Every version that has started, oldest first. */
export const readStartedVersions = async (homeDir: string): Promise<readonly string[]> => {
  const log = await readFile(join(homeDir, '.offtab', 'logs', 'main.log'), 'utf8');
  return [...log.matchAll(/"Offtab started","details":\{"version":"([^"]+)"/g)].map(
    ([, version = '']) => version,
  );
};
