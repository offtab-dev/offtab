import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { OfftabError } from '../shared/errors';
import type { OpenAppLog } from './app-log';
import { killTree, killTreeAndWait, TREE_OPTIONS } from './process-tree';
import type { Program, Sandbox } from './sandbox';

export interface CommandRun extends Program {
  readonly appName: string;
  /** What the log calls it, such as `onInstall`. */
  readonly label: string;
  /** The command, as the log shows it. */
  readonly description: string;
  /** The app's folder. */
  readonly cwd: string;
  readonly timeoutMs: number;
  /** Added to Offtab's own. `undefined` takes one away. */
  readonly env?: Readonly<Record<string, string | undefined>>;
  /** Stops the command early. */
  readonly signal?: AbortSignal | undefined;
}

export type CommandResult =
  | { readonly outcome: 'ok' }
  | { readonly outcome: 'failed'; readonly exitCode: number | null }
  | { readonly outcome: 'timeout' }
  | { readonly outcome: 'not-started'; readonly cause: Error };

const describeResult = (result: CommandResult): string => {
  if (result.outcome === 'failed') return `failed (exit code ${String(result.exitCode)})`;
  if (result.outcome === 'not-started') return `couldn't start (${result.cause.message})`;
  return result.outcome;
};

/** The code of the error from a command that was stopped, or refused, because Offtab is closing. */
export const CLOSING_CODE = 'OFFTAB_CLOSING';

/** Runs commands for apps in the sandbox, with their output in each app's log. */
export class CommandRunner {
  private readonly running = new Set<ChildProcess>();
  private isClosing = false;

  constructor(
    private readonly openLog: OpenAppLog,
    private readonly sandbox: Pick<Sandbox, 'wrap'>,
  ) {}

  /** Throws if Offtab closes before the command has worked. */
  async run(command: CommandRun): Promise<CommandResult> {
    const program = await this.sandbox.wrap(command);
    command.signal?.throwIfAborted();
    this.checkNotClosing();
    const log = this.openLog(command.appName);
    try {
      log.note(command.label, command.description);
      const result = await this.waitFor(
        this.start({ ...command, ...program }, log.getFile()),
        command,
      );
      log.note(command.label, describeResult(result));
      if (result.outcome !== 'ok') this.checkNotClosing();
      return result;
    } finally {
      log.close();
    }
  }

  isBusy(): boolean {
    return this.running.size > 0;
  }

  /** Stops every running command, and never starts another. Resolves once they've all gone. */
  async stopAll(): Promise<void> {
    this.isClosing = true;
    await Promise.all([...this.running].map(killTreeAndWait));
  }

  private checkNotClosing(): void {
    if (this.isClosing) throw new OfftabError(CLOSING_CODE, 'Offtab is closing.');
  }

  private start({ program, args, cwd, env }: CommandRun, log: number): ChildProcess {
    // The output goes straight to the file. With a pipe, a command that leaves a process running in
    // the background would never look finished.
    return spawn(program, args, {
      ...TREE_OPTIONS,
      cwd,
      env: { ...process.env, ...env },
      stdio: ['ignore', log, log],
    });
  }

  private async waitFor(
    child: ChildProcess,
    { timeoutMs, signal }: CommandRun,
  ): Promise<CommandResult> {
    this.running.add(child);
    let hasTimedOut = false;
    const stop = (): void => {
      killTree(child);
    };
    const timer = setTimeout(() => {
      hasTimedOut = true;
      stop();
    }, timeoutMs);
    signal?.addEventListener('abort', stop);

    const result = await new Promise<CommandResult>((resolve) => {
      child.once('error', (cause) => {
        resolve({ outcome: 'not-started', cause });
      });
      child.once('exit', (exitCode) => {
        if (hasTimedOut) resolve({ outcome: 'timeout' });
        else resolve(exitCode === 0 ? { outcome: 'ok' } : { outcome: 'failed', exitCode });
      });
    });
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
    this.running.delete(child);
    return result;
  }
}
