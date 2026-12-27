/**
 * Text that Offtab saves encrypted, such as access tokens. Only the app's backend can read it,
 * because apps' pages could read each other's.
 */
export interface AppSecrets {
  readonly hasSecret: (key: string) => Promise<boolean>;
  readonly setSecret: (key: string, value: string) => Promise<void>;
  readonly deleteSecret: (key: string) => Promise<void>;
}
