import { existsSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import type { AppNode } from '../shared/node-status';
import { packagesInNpmLockfile } from './npm-lockfile';
import { NPM_LOCKFILE } from './npm-project';
import type { RunPackageCommand } from './package-command';
import { MIN_AGE_DAYS } from './package-tool';
import type { PackageRun, PackageTool } from './package-tool';

const MS_PER_DAY = 86_400_000;
const NPM_FILE = 'npm-cli.js';
const QUIET = ['--no-audit', '--no-fund', '--no-update-notifier'];

/** The npm that came with a Node, or `undefined` if there's none beside it. */
export const findNpm = async ({ path, source }: AppNode): Promise<string | undefined> => {
  if (source === 'built-in') return undefined;
  const folder = dirname(path);
  if (process.platform === 'win32') {
    const file = join(folder, 'node_modules', 'npm', 'bin', NPM_FILE);
    return existsSync(file) ? file : undefined;
  }
  try {
    const file = await realpath(join(folder, 'npm'));
    // Some version managers have a stand-in there instead, which Node can't run.
    return basename(file) === NPM_FILE ? file : undefined;
  } catch {
    return undefined;
  }
};

/** The user's own npm. `npmFile` is its `npm-cli.js`. */
export const createNpm = (
  runCommand: RunPackageCommand,
  npmFile: string,
  npmUrl: string,
): PackageTool => {
  const runNpm = (run: PackageRun, args: readonly string[]): Promise<void> =>
    runCommand(run, { label: 'npm', file: npmFile, args: [...args, ...QUIET] });

  return {
    lockfile: NPM_LOCKFILE,
    resolve: (run, args = ['install']) => {
      const newest = new Date(Date.now() - MIN_AGE_DAYS * MS_PER_DAY).toISOString();
      const options = ['--package-lock-only', '--ignore-scripts', `--before=${newest}`];
      return runNpm(run, [...args, ...options]);
    },
    download: (run) => runNpm(run, run.canRunScripts ? ['ci'] : ['ci', '--ignore-scripts']),
    packagesIn: (lockfile) => packagesInNpmLockfile(lockfile, npmUrl),
  };
};
