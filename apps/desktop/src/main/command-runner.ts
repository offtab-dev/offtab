import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { closeSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { rotateLogIfFull } from './log-rotation';

const isWindows = process.platform === 'win32';
const OWNER_ONLY = 0o600;

export interface CommandRun {
  readonly appName: string;
  /** What the log calls it, such as `onInstall`. */
  readonly label: string;
  /** The command, as the log shows it. */
  readonly description: string;
  readonly program: string;
  readonly args: readonly string[];
  /** The app's folder. */
  readonly cwd: string;
  readonly timeoutMs: number;
  readonly env?: Readonly<Record<string, string>>;
}

export type CommandResult =
  | { readonly outcome: 'ok' }
  | { readonly outcome: 'failed'; readonly exitCode: number | null }
  | { readonly outcome: 'timeout' }
  | { readonly outcome: 'not-started'; readonly cause: Error };

/** Stops a process and everything it started. On Linux and macOS each command leads its own group. */
const killTree = ({ pid }: ChildProcess): void => {
  if (pid === undefined) return;
  if (isWindows) {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // The whole group has already exited.
  }
};

const describeResult = (result: CommandResult): string => {
  if (result.outcome === 'failed') return `failed (exit code ${String(result.exitCode)})`;
  if (result.outcome === 'not-started') return `couldn't start (${result.cause.message})`;
  return result.outcome;
};

/** Runs commands for apps, with their output in `{logDir}/{app name}.log`. */
export class CommandRunner {
  private readonly running = new Set<ChildProcess>();

  constructor(private readonly logDir: string) {}

  async run(command: CommandRun): Promise<CommandResult> {
    const log = this.openLog(command.appName);
    const note = (text: string): void => {
      writeSync(log, `[${new Date().toISOString()}] ${command.label}: ${text}\n`);
    };
    try {
      note(command.description);
      const result = await this.waitFor(this.start(command, log), command.timeoutMs);
      note(describeResult(result));
      return result;
    } finally {
      closeSync(log);
    }
  }

  /** Stops every running command. Call when Offtab quits, or nothing would enforce their limits. */
  stopAll(): void {
    for (const child of this.running) killTree(child);
  }

  private openLog(appName: string): number {
    mkdirSync(this.logDir, { recursive: true, mode: 0o700 });
    const file = join(this.logDir, `${appName}.log`);
    rotateLogIfFull(file);
    return openSync(file, 'a', OWNER_ONLY);
  }

  private start({ program, args, cwd, env }: CommandRun, log: number): ChildProcess {
    // The output goes straight to the file. With a pipe, a command that leaves a process running in
    // the background would never look finished.
    return spawn(program, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: ['ignore', log, log],
      detached: !isWindows,
      windowsHide: true,
    });
  }

  private async waitFor(child: ChildProcess, timeoutMs: number): Promise<CommandResult> {
    this.running.add(child);
    let hasTimedOut = false;
    const timer = setTimeout(() => {
      hasTimedOut = true;
      killTree(child);
    }, timeoutMs);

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
    this.running.delete(child);
    return result;
  }
}
