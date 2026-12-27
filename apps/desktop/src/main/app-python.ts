import { realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { APP_DATA_DIR } from './app-data';
import type { CommandRunner } from './command-runner';
import type { Logger } from './logger';
import { createPythonFinder, isSupported } from './machine-python';
import { ensurePackages, hasRequirements } from './python-packages';
import { probePython } from './python-probe';
import type { Python } from './python-probe';
import type { Sandbox } from './sandbox';

/** How to run an app's Python files. */
export interface AppPython {
  /** The interpreter's full path. */
  readonly path: string;
  /** Extra environment variables it needs. */
  readonly env: Readonly<Record<string, string>>;
}

interface AppPythonDeps {
  readonly commands: Pick<CommandRunner, 'run'>;
  readonly logger: Logger;
  readonly sandbox: Pick<Sandbox, 'wrap'>;
  readonly findPython?: () => Promise<Python>;
  /** Holds a folder for each app's data. */
  readonly dataRoot?: string;
}

/** The Python in the app's `.venv`, if it works. A half-made venv may run the computer's instead. */
const findVenvPython = async (
  appFolder: string,
  sandbox: AppPythonDeps['sandbox'],
): Promise<string | undefined> => {
  const venv = join(appFolder, '.venv');
  const file = process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python3'];
  const path = join(venv, ...file);
  // The app could have put any program there.
  const { program, args } = await sandbox.wrap({ program: path, args: [] });
  const python = await probePython([program, ...args]);
  if (!python || !isSupported(python)) return undefined;
  try {
    return (await realpath(python.prefix)) === (await realpath(venv)) ? path : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Chooses the Python for an app: the computer's with the app's `requirements.txt` installed, or the
 * app's own `.venv`, or the computer's as it is.
 */
export const createAppPythonResolver = ({
  commands,
  logger,
  sandbox,
  findPython = createPythonFinder(),
  dataRoot = APP_DATA_DIR,
}: AppPythonDeps) => {
  return async (appName: string, appFolder: string, signal?: AbortSignal): Promise<AppPython> => {
    if (hasRequirements(appFolder)) {
      const python = await findPython();
      const dataFolder = join(dataRoot, appName);
      const request = { appName, appFolder, dataFolder, python, signal };
      const packages = await ensurePackages(request, { commands, logger });
      return { path: python.path, env: { PYTHONPATH: packages } };
    }
    const venvPython = await findVenvPython(appFolder, sandbox);
    return { path: venvPython ?? (await findPython()).path, env: {} };
  };
};
