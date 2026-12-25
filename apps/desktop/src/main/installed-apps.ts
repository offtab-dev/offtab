import { readFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { z } from 'zod';
import { appApprovalSchema } from '../shared/app-approval';
import { DATA_DIR } from './data-folder';
import { writeJsonFileSync } from './json-file';
import type { Logger } from './logger';

const APPS_FILE = join(DATA_DIR, 'apps.json');

const installedAppSchema = z.object({
  isEnabled: z.boolean(),
  /** The folder's name inside the apps directory. */
  folder: z.string(),
  /** Compared with `app.json` to know when to run `onUpdate`. */
  lastSeenVersion: z.string(),
  /** What the user agreed to at review. `null` until then. */
  approved: appApprovalSchema.nullable(),
  /** Whether an open page reloads when the app's files change. */
  isDevMode: z.boolean().default(false),
});

const appsFileSchema = z.record(manifestSchema.shape.name, installedAppSchema);

export type InstalledApp = z.infer<typeof installedAppSchema>;

export interface InstalledApps {
  /** Whether a corrupt file was set aside at startup, so every app is new again. */
  readonly wasReset: boolean;
  /** Every known app by its `name`, including apps whose folder has gone. */
  readonly getAll: () => ReadonlyMap<string, InstalledApp>;
  readonly set: (name: string, app: InstalledApp) => void;
  /** Forgets an app. Only call this once the user has said what to do with its data. */
  readonly remove: (name: string) => void;
}

const readIfExists = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
};

const parseApps = (text: string): Record<string, InstalledApp> | undefined => {
  try {
    return appsFileSchema.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
};

interface SavedApps {
  readonly saved: Record<string, InstalledApp>;
  readonly wasReset: boolean;
}

/** Reads the file. A corrupt one is moved aside, so nothing in it is lost, and Offtab starts empty. */
const readApps = async (file: string, logger: Logger): Promise<SavedApps> => {
  const text = await readIfExists(file);
  if (text === undefined) return { saved: {}, wasReset: false };

  const saved = parseApps(text);
  if (saved) return { saved, wasReset: false };

  const backup = `${file}.corrupt-${String(Date.now())}`;
  await rename(file, backup);
  logger.warn('apps.json was corrupt. Starting with no installed apps.', { backup });
  return { saved: {}, wasReset: true };
};

/** Which apps are enabled and what was approved, saved in `~/.offtab/apps.json`. */
export const loadInstalledApps = async (
  logger: Logger,
  file: string = APPS_FILE,
): Promise<InstalledApps> => {
  // A map, because an app may be called "constructor", which every plain object already has.
  const { saved, wasReset } = await readApps(file, logger);
  let apps: ReadonlyMap<string, InstalledApp> = new Map(Object.entries(saved));

  const save = (updated: ReadonlyMap<string, InstalledApp>): void => {
    writeJsonFileSync(file, Object.fromEntries(updated));
    apps = updated;
  };

  return {
    wasReset,
    getAll: () => apps,
    set: (name, app) => {
      save(new Map(apps).set(name, app));
    },
    remove: (name) => {
      save(new Map([...apps].filter(([each]) => each !== name)));
    },
  };
};
