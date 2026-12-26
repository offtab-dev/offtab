import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';
import type { CommandRunner } from './command-runner';
import { readJsonFile, writeJsonFile } from './json-file';
import type { Logger } from './logger';
import type { Python } from './python-probe';
import { pointsElsewhere } from './requirements-text';

const REQUIREMENTS = 'requirements.txt';
const STAMP_FILE = '.offtab-stamp.json';
const INSTALL_TIMEOUT_MS = 300_000;
const PIP_OPTIONS = ['--disable-pip-version-check', '--no-input', '--progress-bar', 'off'];
/** These settings, common on developers' computers, don't work with `--target`. */
const PIP_ENV = { PIP_USER: '0', PIP_REQUIRE_VIRTUALENV: '0' };

/** What the packages were installed for. */
const stampSchema = z.object({ requirements: z.string(), python: z.string() });
type Stamp = z.infer<typeof stampSchema>;

export interface PackagesRequest {
  readonly appName: string;
  /** The app's folder. */
  readonly appFolder: string;
  /** Offtab's folder for the app's data. The packages go in `deps`. */
  readonly dataFolder: string;
  readonly python: Python;
  /** Stops an install that's running. */
  readonly signal?: AbortSignal | undefined;
}

interface PackagesDeps {
  readonly commands: Pick<CommandRunner, 'run'>;
  readonly logger: Logger;
}

export const hasRequirements = (appFolder: string): boolean =>
  existsSync(join(appFolder, REQUIREMENTS));

const foldersIn = (dataFolder: string) => ({
  current: join(dataFolder, 'deps'),
  staged: join(dataFolder, 'deps-new'),
  previous: join(dataFolder, 'deps-old'),
});
type Folders = ReturnType<typeof foldersIn>;

const remove = (folder: string): Promise<void> => rm(folder, { recursive: true, force: true });

/** Puts back the last working packages if `swapIn` didn't finish. */
const restorePrevious = async ({ current, previous }: Folders): Promise<void> => {
  if (!existsSync(current) && existsSync(previous)) await rename(previous, current);
};

const swapIn = async (folders: Folders): Promise<void> => {
  const { current, staged, previous } = folders;
  await remove(previous);
  if (existsSync(current)) await rename(current, previous);
  try {
    await rename(staged, current);
  } finally {
    await restorePrevious(folders);
  }
  await remove(previous);
};

/** Installs into a new folder first, so a failure leaves the last working packages alone. */
const install = async (
  { appName, appFolder, python, signal }: PackagesRequest,
  folders: Folders,
  stamp: Stamp,
  commands: PackagesDeps['commands'],
): Promise<void> => {
  const { staged } = folders;
  await remove(staged);
  await mkdir(staged, { recursive: true, mode: 0o700 });
  try {
    // -I stops the app's own files, such as a logging.py, replacing the modules pip uses.
    const pip = ['-I', '-m', 'pip', 'install', ...PIP_OPTIONS];
    const result = await commands.run({
      appName,
      label: 'pip',
      description: `install -r ${REQUIREMENTS}`,
      program: python.path,
      args: [...pip, '--target', staged, '-r', REQUIREMENTS],
      cwd: appFolder,
      timeoutMs: INSTALL_TIMEOUT_MS,
      env: PIP_ENV,
      signal,
    });
    if (result.outcome !== 'ok') {
      const message = `Python packages couldn't be installed. See ~/.offtab/logs/apps/${appName}.log.`;
      throw new OfftabError('PYTHON_PACKAGES_FAILED', message);
    }
    await writeJsonFile(join(staged, STAMP_FILE), stamp);
    await swapIn(folders);
  } finally {
    await remove(staged);
  }
};

/**
 * Installs an app's `requirements.txt`, unless nothing can have changed since the last time. Returns
 * the folder with the packages. If installing fails, the last working ones are used if they can be.
 */
export const ensurePackages = async (
  request: PackagesRequest,
  { commands, logger }: PackagesDeps,
): Promise<string> => {
  const { appName, appFolder, dataFolder, python } = request;
  const folders = foldersIn(dataFolder);
  await restorePrevious(folders);

  const text = await readFile(join(appFolder, REQUIREMENTS), 'utf8');
  const requirements = createHash('sha256').update(text).digest('hex');
  const stampFile = join(folders.current, STAMP_FILE);
  const saved = await readJsonFile(stampFile, stampSchema.nullable(), null);
  const isSamePython = saved?.python === python.tag;
  const isUnchanged = saved?.requirements === requirements && !pointsElsewhere(text);
  if (isSamePython && isUnchanged) return folders.current;

  try {
    if (!python.hasPip) {
      const message = `This app needs pip, and ${python.path} doesn't have it. Install pip, then try again.`;
      throw new OfftabError('PIP_MISSING', message);
    }
    await install(request, folders, { requirements, python: python.tag }, commands);
  } catch (error) {
    if (!isSamePython) throw error;
    logger.warn("Python packages couldn't be updated, so the old ones are used", {
      app: appName,
      error,
    });
  }
  return folders.current;
};
