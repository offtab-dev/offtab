import { spawn } from 'node:child_process';
import type { ChildProcessByStdio } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Writable } from 'node:stream';
import { DATA_DIR } from './data-folder';
import keeperScript from './keeper.mts?raw';
import type { Logger } from './logger';

const KEEPER_DIR = join(DATA_DIR, 'lib');

/** Stops backends if Offtab dies without stopping them itself. */
export interface BackendKeeper {
  /** Takes the process that leads a backend's group. Call the result once the group has gone. */
  readonly watch: (pid: number) => () => void;
  /** Ends the keeper, which stops anything still watched. */
  readonly close: () => void;
}

type KeeperProcess = ChildProcessByStdio<Writable, null, null>;

const startKeeper = (file: string, logger: Logger): KeeperProcess => {
  const child = spawn(process.execPath, [file], {
    // In its own group, so what kills Offtab's group doesn't kill it too.
    detached: true,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: ['pipe', 'ignore', 'ignore'],
  });
  child.once('error', (error) => {
    logger.warn("Backends won't be stopped if Offtab crashes", error);
  });
  // It has died. The next change starts another.
  child.stdin.on('error', () => undefined);
  child.unref();
  return child;
};

/** The keeper is a separate process, which starts with the first backend. */
export const createBackendKeeper = async (
  logger: Logger,
  folder: string = KEEPER_DIR,
): Promise<BackendKeeper> => {
  // Windows stops backends itself, because they aren't started as `detached`.
  if (process.platform === 'win32') return { watch: () => () => undefined, close: () => undefined };

  const file = join(folder, 'keeper.mts');
  await mkdir(folder, { recursive: true });
  await writeFile(file, keeperScript);
  const pids = new Set<number>();
  let keeper: KeeperProcess | undefined;

  const update = (): void => {
    if (!keeper) {
      const started = startKeeper(file, logger);
      started.once('close', () => {
        if (keeper === started) keeper = undefined;
      });
      keeper = started;
    }
    keeper.stdin.write(`${[...pids].join(' ')}\n`);
  };

  return {
    watch: (pid) => {
      pids.add(pid);
      update();
      return () => {
        if (pids.delete(pid)) update();
      };
    },
    close: () => {
      keeper?.stdin.end();
      keeper = undefined;
    },
  };
};
