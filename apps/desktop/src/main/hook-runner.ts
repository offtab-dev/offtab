import { delimiter } from 'node:path';
import type { HookName } from '../shared/hook-names';
import type { AppCallServer } from './app-call-server';
import { appEnvironment } from './app-data';
import { pythonPathFor } from './client-files';
import type { ClientFiles } from './client-files';
import type { CommandResult, CommandRun, CommandRunner } from './command-runner';

export interface HookRun extends Pick<CommandRun, 'appName' | 'cwd' | 'timeoutMs' | 'env'> {
  readonly hook: HookName;
  readonly command: string;
}

interface HookDeps {
  readonly commands: Pick<CommandRunner, 'run'>;
  /** Goes first on the PATH, so hooks find Offtab's `node`. */
  readonly binDir: string;
  /** Lets Python in a hook import `offtab`. Offtab's `node` does this by itself. */
  readonly clients: Pick<ClientFiles, 'pythonFolder'>;
  /** Lets hooks call Offtab while they run. */
  readonly callServer: Pick<AppCallServer, 'admit'>;
  /** Holds a folder for each app's data. */
  readonly dataRoot: string;
}

const shellFor = (command: string): Pick<CommandRun, 'program' | 'args'> => {
  if (process.platform !== 'win32') return { program: 'sh', args: ['-c', command] };
  const options = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass'];
  return { program: 'powershell.exe', args: [...options, '-Command', command] };
};

/** Runs apps' setup hooks in the system's shell. */
export class HookRunner {
  constructor(private readonly deps: HookDeps) {}

  async run({ hook, command, env, ...run }: HookRun): Promise<CommandResult> {
    const { commands, binDir, clients, callServer, dataRoot } = this.deps;
    const appEnv = await appEnvironment(run.appName, dataRoot);
    const access = callServer.admit(run.appName);
    const paths = {
      PATH: [binDir, process.env.PATH ?? ''].join(delimiter),
      PYTHONPATH: pythonPathFor(clients),
    };
    try {
      return await commands.run({
        ...run,
        ...shellFor(command),
        label: hook,
        description: command,
        env: { ...env, ...appEnv, ...access.env, ...paths },
      });
    } finally {
      access.revoke();
    }
  }
}
