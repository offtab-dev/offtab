import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { SandboxLevel } from '../shared/sandbox-level';
import type { HiddenPaths } from './hidden-paths';
import { hideOnLinux } from './hide-on-linux';
import { hideOnMac } from './hide-on-mac';
import type { Logger } from './logger';

const execute = promisify(execFile);
const TEST_TIMEOUT_MS = 10_000;

export interface Program {
  readonly program: string;
  readonly args: readonly string[];
}

/**
 * Hides credentials from the programs that apps run, on Linux and macOS. It isn't a wall: a program
 * can ask the system to start another one outside it, such as with `systemd-run` or `launchctl`.
 * `strict` stops that on Linux.
 */
export interface Sandbox {
  /** Whether it works on this computer, even if the user has turned it off. */
  readonly isAvailable: () => Promise<boolean>;
  /** How to run a program in the sandbox, or as it is if there's no sandbox. Keeps its process id. */
  readonly wrap: (program: Program) => Promise<Program>;
}

interface SandboxDeps {
  readonly hiddenPaths: HiddenPaths;
  /** Read each time a program starts. */
  readonly getLevel: () => SandboxLevel;
  readonly logger: Logger;
}

type HidePaths = (paths: readonly string[], program: Program) => Promise<Program>;

const HIDE_PATHS: Readonly<Partial<Record<NodeJS.Platform, HidePaths>>> = {
  linux: hideOnLinux,
  darwin: hideOnMac,
};

export const createSandbox = ({ hiddenPaths, getLevel, logger }: SandboxDeps): Sandbox => {
  const hidePaths = HIDE_PATHS[process.platform];

  /** Some Linux systems turn namespaces off, or only let them do part of this. */
  const tryOut = async (): Promise<boolean> => {
    if (!hidePaths) return false;
    try {
      const { program, args } = await hidePaths(hiddenPaths.auto, { program: 'true', args: [] });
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
      const level = getLevel();
      if (!hidePaths || level === 'off') return program;
      if (!(await isAvailable())) return program;
      return hidePaths(hiddenPaths[level], program);
    },
  };
};
