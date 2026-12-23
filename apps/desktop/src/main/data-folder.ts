import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** `~/.offtab` on every OS. Holds Offtab's settings, state and app data. */
export const DATA_DIR = join(homedir(), '.offtab');

const OWNER_ONLY = 0o700;

export const ensureDataDir = async (): Promise<void> => {
  await mkdir(DATA_DIR, { recursive: true, mode: OWNER_ONLY });
};
