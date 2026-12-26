import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';

const startedSchema = z.object({
  /** The backend, then its helper. */
  pids: z.tuple([z.number(), z.number()]),
  folder: z.string(),
  secretLength: z.number(),
});

/** What a test backend wrote down when it started. */
export const readStarted = async (dataFolder: string) =>
  startedSchema.parse(JSON.parse(await readFile(join(dataFolder, 'started.json'), 'utf8')));

export const isRunning = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
