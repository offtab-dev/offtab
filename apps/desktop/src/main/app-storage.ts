import { join } from 'node:path';
import { addConfigDefaults, findConfigProblems } from '@offtab/manifest/config-schema';
import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';
import { ensureAppFolder } from './app-data';
import { readJsonObject, writeJsonFile } from './json-file';
import type { JsonObject } from './json-file';
import { createTurns } from './turns';

/** The files in an app's data folder. `docs/backend-sdk.md` tells apps not to use these names. */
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
    new Map(Object.entries(await readJsonObject(join(folder, DATA_FILE))));

  const changeData = (name: string, change: (data: Map<string, unknown>) => void): Promise<void> =>
    withFolder(name, async (folder) => {
      const data = await readData(folder);
      change(data);
      await writeJsonFile(join(folder, DATA_FILE), Object.fromEntries(data));
    });

  return {
    getConfig: async (name) => {
      const schema = configSchemaOf(name);
      const saved = await withFolder(name, (folder) => readJsonObject(join(folder, CONFIG_FILE)));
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
