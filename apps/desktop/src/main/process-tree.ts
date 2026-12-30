import { spawnSync } from 'node:child_process';
import type { ChildProcess, SpawnOptions } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';

const isWindows = process.platform === 'win32';

/** Start with these so `killTree` works: on Linux and macOS the process leads its own group. */
export const TREE_OPTIONS = { detached: !isWindows, windowsHide: true } satisfies SpawnOptions;

const hasExited = ({ pid, exitCode, signalCode }: ChildProcess): boolean =>
  pid === undefined || exitCode !== null || signalCode !== null;

const signalGroup = (pid: number, signal: NodeJS.Signals): void => {
  try {
    process.kill(-pid, signal);
  } catch {
    // The whole group has already exited.
  }
};

/** Stops a process and everything it started, at once. */
export const killTree = (child: ChildProcess): void => {
  const { pid } = child;
  if (pid === undefined) return;
  if (!isWindows) {
    signalGroup(pid, 'SIGKILL');
    return;
  }
  // Windows can give an exited process's id to another program.
  if (hasExited(child)) return;
  spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
};

/** Stops a process and everything it started. Resolves once the process has gone. */
export const killTreeAndWait = async (child: ChildProcess): Promise<void> => {
  const exited = hasExited(child) ? undefined : once(child, 'exit');
  killTree(child);
  await exited;
};

/**
 * Asks a process to stop, then kills whatever is left of its tree. Windows has no way to ask, so
 * it's killed at once there.
 */
export const stopTree = async (child: ChildProcess, graceMs: number): Promise<void> => {
  const exited = hasExited(child) ? undefined : once(child, 'exit');
  if (exited && !isWindows && child.pid !== undefined) {
    signalGroup(child.pid, 'SIGTERM');
    await Promise.race([exited, sleep(graceMs, undefined, { ref: false })]);
  }
  // Also when it has exited: something it started may still be running.
  killTree(child);
  await exited;
};
