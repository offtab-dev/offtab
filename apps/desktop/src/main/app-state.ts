import { join } from 'node:path';
import { z } from 'zod';
import { DATA_DIR } from './data-folder';
import { readJsonFile, writeJsonFile, writeJsonFileSync } from './json-file';

const STATE_FILE = join(DATA_DIR, 'state.json');

const boundsSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const appStateSchema = z.object({
  window: z.object({ bounds: boundsSchema, isMaximized: z.boolean() }).optional(),
  hasShownTrayHint: z.boolean().default(false),
});

export type AppState = z.infer<typeof appStateSchema>;

/** Window position and one-off flags that Offtab remembers between runs. */
export const loadAppState = async (): Promise<AppState> => {
  return readJsonFile(STATE_FILE, appStateSchema, { hasShownTrayHint: false });
};

export const saveAppState = async (state: AppState): Promise<void> => {
  await writeJsonFile(STATE_FILE, state);
};

export const saveAppStateSync = (state: AppState): void => {
  writeJsonFileSync(STATE_FILE, state);
};
