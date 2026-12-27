import { join } from 'node:path';
import { addConfigDefaults, findConfigProblems } from '@offtab/manifest/config-schema';
import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';
import { ensureAppFolder } from './app-data';
import { readIfExists, writeJsonFile } from './json-file';

type JsonObject = Readonly<Record<string, unknown>>;

/** The files in an app's data folder. `docs/backends.md` tells apps not to use these names. */
const CONFIG_FILE = 'config.json';
const DATA_FILE = 'data.json';

/** What Offtab saves for each app. Every `name` must be a valid app name. */
export interface AppStorage {
  /** With the defaults from the app's `configSchema`. */
  readonly getConfig: (name: string) => Promise<JsonObject>;
  /** Replaces the whole config, if it matches the app's `configSchema`. */
  readonly setConfig: (name: string, config: JsonObject) => Promise<void>;
  /** `null` when nothing is saved with this key. */
  readonly getData: (name: string, key: string) => Promise<unknown>;
  readonly setData: (name: string, key: string, value: unknown) => Promise<void>;
  readonly deleteData: (name: string, key: string) => Promise<void>;
}

interface StorageDeps {
  readonly catalogue: Pick<AppCatalogue, 'find'>;
  readonly dataRoot: string;
}

const parseObject = (text: string): JsonObject | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);
    return isObject ? (value as JsonObject) : undefined;
  } catch {
    return undefined;
  }
};

/** Refuses a file it can't read, because starting again would lose what's in it. */
const readObject = async (folder: string, file: string): Promise<JsonObject> => {
  const text = await readIfExists(join(folder, file));
  if (text === undefined) return {};
  const value = parseObject(text);
  if (value) return value;
  throw new OfftabError('DATA_CORRUPT', `The app's ${file} isn't a JSON object. Fix or delete it.`);
};

const runAfter = async <T>(previous: unknown, task: () => Promise<T>): Promise<T> => {
  await Promise.allSettled([previous]);
  return task();
};

/** Runs one task at a time for each app. Two at once could lose a change. */
const createTurns = () => {
  const last = new Map<string, Promise<unknown>>();
  return <T>(name: string, task: () => Promise<T>): Promise<T> => {
    const result = runAfter(last.get(name), task);
    last.set(name, result);
    return result;
  };
};

export const createAppStorage = ({ catalogue, dataRoot }: StorageDeps): AppStorage => {
  const inTurn = createTurns();

  const withFolder = <T>(name: string, task: (folder: string) => Promise<T>): Promise<T> =>
    inTurn(name, async () => task(await ensureAppFolder(name, dataRoot)));

  const configSchemaOf = (name: string): JsonObject => {
    const app = catalogue.find(name);
    if (app) return app.manifest.setup?.configSchema ?? {};
    throw new OfftabError('APP_UNAVAILABLE', "Offtab can't read this app's app.json.");
  };

  /** A map, because a key may be called "constructor", which every plain object already has. */
  const readData = async (folder: string): Promise<Map<string, unknown>> =>
    new Map(Object.entries(await readObject(folder, DATA_FILE)));

  const changeData = (name: string, change: (data: Map<string, unknown>) => void): Promise<void> =>
    withFolder(name, async (folder) => {
      const data = await readData(folder);
      change(data);
      await writeJsonFile(join(folder, DATA_FILE), Object.fromEntries(data));
    });

  return {
    getConfig: async (name) => {
      const schema = configSchemaOf(name);
      const saved = await withFolder(name, (folder) => readObject(folder, CONFIG_FILE));
      return addConfigDefaults(schema, saved);
    },
    setConfig: async (name, config) => {
      const problems = findConfigProblems(configSchemaOf(name), config);
      if (problems.length > 0) throw new OfftabError('INVALID_CONFIG', problems.join('; '));
      await withFolder(name, (folder) => writeJsonFile(join(folder, CONFIG_FILE), config));
    },
    getData: (name, key) =>
      withFolder(name, async (folder) => (await readData(folder)).get(key) ?? null),
    setData: (name, key, value) =>
      changeData(name, (data) => {
        data.set(key, value);
      }),
    deleteData: (name, key) =>
      changeData(name, (data) => {
        data.delete(key);
      }),
  };
};
