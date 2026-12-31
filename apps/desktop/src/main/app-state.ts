import { join } from 'node:path';
import { z } from 'zod';
import {
  DEFAULT_NOTIFICATION_LIMITS,
  notificationLimitsSchema,
} from '../shared/notification-limits';
import { DEFAULT_NODE_CHOICE, NODE_CHOICES } from '../shared/node-status';
import { DEFAULT_SANDBOX_LEVEL, SANDBOX_LEVELS } from '../shared/sandbox-level';
import { DEFAULT_THEME, THEME_CHOICES } from '../shared/theme';
import { DATA_DIR } from './data-folder';
import { readJsonFile, writeJsonFileSync } from './json-file';
import type { Logger } from './logger';

const STATE_FILE = join(DATA_DIR, 'state.json');
const SAVE_DELAY_MS = 400;

const boundsSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const appStateSchema = z.object({
  window: z.object({ bounds: boundsSchema, isMaximized: z.boolean() }).optional(),
  hasShownTrayHint: z.boolean().default(false),
  hasShownKeyringHint: z.boolean().default(false),
  sidebarCollapsed: z.boolean().default(false),
  isDoNotDisturb: z.boolean().default(false),
  notificationLimits: notificationLimitsSchema.default(DEFAULT_NOTIFICATION_LIMITS),
  sandboxLevel: z.enum(SANDBOX_LEVELS).default(DEFAULT_SANDBOX_LEVEL),
  nodeChoice: z.enum(NODE_CHOICES).default(DEFAULT_NODE_CHOICE),
  /** For the `file` choice. */
  nodeFile: z.string().optional(),
  theme: z.enum(THEME_CHOICES).default(DEFAULT_THEME),
});

export type AppState = z.infer<typeof appStateSchema>;

/** Window position, Offtab's settings and one-off flags that Offtab remembers between runs. */
export const loadAppState = async (): Promise<AppState> => {
  return readJsonFile(STATE_FILE, appStateSchema, appStateSchema.parse({}));
};

export interface AppStateStore {
  readonly get: () => AppState;
  /** Changes the state and saves it shortly after, so bursts of changes write once. */
  readonly update: (changes: Partial<AppState>) => void;
  /** Writes any pending change now. Call before the app exits. Never throws. */
  readonly saveNow: () => void;
}

/** The one owner of `state.json`, so separate parts of Offtab never overwrite each other. */
export const createAppStateStore = (
  initial: AppState,
  logger: Logger,
  file: string = STATE_FILE,
): AppStateStore => {
  let state = initial;
  let saveTimer: NodeJS.Timeout | undefined;

  const saveNow = (): void => {
    clearTimeout(saveTimer);
    try {
      writeJsonFileSync(file, state);
    } catch (error) {
      // Such as a full disk. The next change tries again.
      logger.warn("Offtab's state couldn't be saved", error);
    }
  };

  return {
    get: () => state,
    update: (changes) => {
      state = { ...state, ...changes };
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, SAVE_DELAY_MS);
    },
    saveNow,
  };
};
