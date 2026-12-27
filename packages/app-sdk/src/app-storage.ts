export type AppConfig = Readonly<Record<string, unknown>>;

/** What Offtab saves for the app. Its backend shares it. Values must be JSON. */
export interface AppStorage {
  /** The app's settings, with the defaults from `setup.configSchema` in `app.json`. */
  readonly getAppConfig: () => Promise<AppConfig>;
  /** Replaces all the settings. Fails if they don't match `setup.configSchema`. */
  readonly setAppConfig: (config: AppConfig) => Promise<void>;
  /** What was saved with this key, or `null`. */
  readonly getData: (key: string) => Promise<unknown>;
  readonly setData: (key: string, value: unknown) => Promise<void>;
  readonly deleteData: (key: string) => Promise<void>;
}
