import { delimiter } from 'node:path';
import type { HookName } from '../shared/hook-names';
import type { AppCallServer } from './app-call-server';
import type { CommandResult, CommandRun, CommandRunner } from './command-runner';

export interface HookRun extends Pick<CommandRun, 'appName' | 'cwd' | 'timeoutMs' | 'env'> {
  readonly hook: HookName;
  readonly command: string;
}

const shellFor = (command: string): Pick<CommandRun, 'program' | 'args'> => {
  if (process.platform !== 'win32') return { program: 'sh', args: ['-c', command] };
  const options = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass'];
  return { program: 'powershell.exe', args: [...options, '-Command', command] };
};

/** Runs apps' setup hooks in the system's shell. */
export class HookRunner {
  /**
   * `binDir` goes first on the PATH, so hooks find Offtab's `node`. `callServer` lets them call
   * Offtab while they run.
   */
  constructor(
    private readonly commands: Pick<CommandRunner, 'run'>,
    private readonly binDir: string,
    private readonly callServer: Pick<AppCallServer, 'admit'>,
  ) {}

  async run({ hook, command, env, ...run }: HookRun): Promise<CommandResult> {
    const path = [this.binDir, process.env.PATH ?? ''].join(delimiter);
    const access = this.callServer.admit(run.appName);
    try {
      return await this.commands.run({
        ...run,
        ...shellFor(command),
        label: hook,
        description: command,
        env: { ...env, ...access.env, PATH: path },
      });
    } finally {
      access.revoke();
    }
  }
}
