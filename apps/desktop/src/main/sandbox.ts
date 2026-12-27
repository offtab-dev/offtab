import { execFile } from 'node:child_process';
import { stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { APP_SECRETS_DIR } from './app-data';
import hideFolders from './hide-folders.sh?raw';
import type { Logger } from './logger';

const execute = promisify(execFile);
const TEST_TIMEOUT_MS = 10_000;

/** Other programs' credentials, and Offtab's. Common tools still need `~/.ssh` and `~/.aws`. */
export const HIDDEN_FOLDERS = [
  ...['.gnupg', '.docker', '.azure', '.config/gcloud'].map((path) => join(homedir(), path)),
  APP_SECRETS_DIR,
];

/** Root here is only root of the namespace: it's still the user to everything outside. */
const NEW_NAMESPACE = ['--user', '--map-root-user', '--mount', '--propagation', 'slave'];

export interface Program {
  readonly program: string;
  readonly args: readonly string[];
}

/** Hides folders from the programs that apps run. Only works on Linux. */
export interface Sandbox {
  readonly isAvailable: () => Promise<boolean>;
  /** How to run a program in the sandbox, or as it is if there's no sandbox. Keeps its process id. */
  readonly wrap: (program: Program) => Promise<Program>;
}

interface SandboxDeps {
  readonly folders: readonly string[];
  readonly logger: Logger;
}

const isFolder = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

const inNamespace = (folders: readonly string[], { program, args }: Program): Program => {
  const ids = [process.getuid?.(), process.getgid?.()].map(String);
  const script = ['sh', '-c', hideFolders, 'sh', ...ids, String(folders.length), ...folders];
  return { program: 'unshare', args: [...NEW_NAMESPACE, '--', ...script, program, ...args] };
};

export const createSandbox = ({ folders, logger }: SandboxDeps): Sandbox => {
  const wrapNow = async (program: Program): Promise<Program> => {
    const found = await Promise.all(folders.map(isFolder));
    // There's nothing to hide where there's no folder, and nowhere to put the empty one.
    const existing = folders.filter((_folder, index) => found[index]);
    return inNamespace(existing, program);
  };

  /** Some systems turn namespaces off, or only let them do part of this. */
  const tryOut = async (): Promise<boolean> => {
    if (process.platform !== 'linux') return false;
    const { program, args } = await wrapNow({ program: 'true', args: [] });
    try {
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
      if (!(await isAvailable())) return program;
      return wrapNow(program);
    },
  };
};
