import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { APP_SECRETS_DIR } from './app-data';
import { hideOnLinux } from './hide-on-linux';
import { hideOnMac } from './hide-on-mac';
import type { Logger } from './logger';

const execute = promisify(execFile);
const TEST_TIMEOUT_MS = 10_000;

/** Other programs' credentials, and Offtab's. Common tools still need `~/.ssh` and `~/.aws`. */
export const HIDDEN_FOLDERS = [
  ...['.gnupg', '.docker', '.azure', '.config/gcloud'].map((path) => join(homedir(), path)),
  APP_SECRETS_DIR,
];

export interface Program {
  readonly program: string;
  readonly args: readonly string[];
}

/**
 * Hides folders from the programs that apps run, on Linux and macOS. It isn't a wall: a program can
 * still ask the system to start another one outside it, such as with `systemd-run` or `launchctl`.
 */
export interface Sandbox {
  readonly isAvailable: () => Promise<boolean>;
  /** How to run a program in the sandbox, or as it is if there's no sandbox. Keeps its process id. */
  readonly wrap: (program: Program) => Promise<Program>;
}

interface SandboxDeps {
  readonly folders: readonly string[];
  readonly logger: Logger;
}

type HideFolders = (folders: readonly string[], program: Program) => Promise<Program>;

const HIDE_FOLDERS: Readonly<Partial<Record<NodeJS.Platform, HideFolders>>> = {
  linux: hideOnLinux,
  darwin: hideOnMac,
};

export const createSandbox = ({ folders, logger }: SandboxDeps): Sandbox => {
  const hideFolders = HIDE_FOLDERS[process.platform];

  /** Some Linux systems turn namespaces off, or only let them do part of this. */
  const tryOut = async (): Promise<boolean> => {
    if (!hideFolders) return false;
    try {
      const { program, args } = await hideFolders(folders, { program: 'true', args: [] });
      await execute(program, args, { timeout: TEST_TIMEOUT_MS });
      return true;
    } catch (error) {
      logger.warn("Apps' programs can read saved credentials: the sandbox doesn't work", error);
      return false;
    }
  };

  let availability: Promise<boolean> | undefined;
  const isAvailable = (): Promise<boolean> => (availability ??= tryOut());

  return {
    isAvailable,
    wrap: async (program) => {
      if (!hideFolders || !(await isAvailable())) return program;
      return hideFolders(folders, program);
    },
  };
};
