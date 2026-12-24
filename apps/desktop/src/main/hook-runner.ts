import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { closeSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import type { HookName } from '../shared/app-approval';
import { rotateLogIfFull } from './log-rotation';

const isWindows = process.platform === 'win32';
const OWNER_ONLY = 0o600;

export interface HookRun {
  readonly appName: string;
  readonly hook: HookName;
  readonly command: string;
  /** The app's folder. */
  readonly cwd: string;
  readonly timeoutMs: number;
  readonly env?: Readonly<Record<string, string>>;
}

export type HookResult =
  | { readonly outcome: 'ok' }
  | { readonly outcome: 'failed'; readonly exitCode: number | null }
  | { readonly outcome: 'timeout' }
  | { readonly outcome: 'not-started'; readonly cause: Error };

export interface HookRunnerOptions {
  readonly logDir: string;
  /** Put first on the PATH, so hooks find Offtab's `node`. */
  readonly binDir: string;
}

const shellFor = (command: string): readonly [string, readonly string[]] =>
  isWindows
    ? [
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', command],
      ]
    : ['sh', ['-c', command]];

/** Stops a process and everything it started. On Linux and macOS each hook leads its own group. */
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

const describeResult = (result: HookResult): string => {
  if (result.outcome === 'failed') return `failed (exit code ${String(result.exitCode)})`;
  if (result.outcome === 'not-started') return `couldn't start (${result.cause.message})`;
  return result.outcome;
};

/** Runs apps' setup hooks, with their output in `{logDir}/{app name}.log`. */
export class HookRunner {
  private readonly running = new Set<ChildProcess>();

  constructor(private readonly options: HookRunnerOptions) {}

  async run(hookRun: HookRun): Promise<HookResult> {
    const log = this.openLog(hookRun.appName);
    const note = (text: string): void => {
      writeSync(log, `[${new Date().toISOString()}] ${hookRun.hook}: ${text}\n`);
    };
    try {
      note(hookRun.command);
      const result = await this.waitFor(this.start(hookRun, log), hookRun.timeoutMs);
      note(describeResult(result));
      return result;
    } finally {
      closeSync(log);
    }
  }

  /** Stops every running hook. Call when Offtab quits, or nothing would enforce their limits. */
  stopAll(): void {
    for (const child of this.running) killTree(child);
  }

  private openLog(appName: string): number {
    mkdirSync(this.options.logDir, { recursive: true, mode: 0o700 });
    const file = join(this.options.logDir, `${appName}.log`);
    rotateLogIfFull(file);
    return openSync(file, 'a', OWNER_ONLY);
  }

  private start({ command, cwd, env }: HookRun, log: number): ChildProcess {
    const [shell, args] = shellFor(command);
    const path = [this.options.binDir, process.env.PATH ?? ''].join(delimiter);
    // The output goes straight to the file. With a pipe, a hook that leaves a process running in
    // the background would never look finished.
    return spawn(shell, args, {
      cwd,
      env: { ...process.env, ...env, PATH: path },
      stdio: ['ignore', log, log],
      detached: !isWindows,
      windowsHide: true,
    });
  }

  private async waitFor(child: ChildProcess, timeoutMs: number): Promise<HookResult> {
    this.running.add(child);
    let hasTimedOut = false;
    const timer = setTimeout(() => {
      hasTimedOut = true;
      killTree(child);
    }, timeoutMs);

    const result = await new Promise<HookResult>((resolve) => {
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
