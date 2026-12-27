import { mkdir } from 'node:fs/promises';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';
import { secretsFileOf } from './app-data';
import { readJsonObject, writeJsonFile } from './json-file';
import type { SecretCipher } from './secret-cipher';
import { createTurns } from './turns';

const OWNER_ONLY = 0o700;

/** What's encrypted. It says whose it is, so an app can't copy another's into its own file. */
const secretSchema = z.object({ app: z.string(), key: z.string(), value: z.string() });

/** Encrypted text that Offtab saves for each app. Every `name` must be a valid app name. */
export interface AppSecrets {
  /** `null` when nothing is saved with this key. */
  readonly get: (name: string, key: string) => Promise<string | null>;
  readonly has: (name: string, key: string) => Promise<boolean>;
  readonly set: (name: string, key: string, value: string) => Promise<void>;
  readonly remove: (name: string, key: string) => Promise<void>;
}

interface SecretsDeps {
  readonly cipher: SecretCipher;
  readonly secretsRoot: string;
  /** Called after each secret that's saved with weak protection. */
  readonly onWeakSecret: () => void;
}

export const createAppSecrets = ({
  cipher,
  secretsRoot,
  onWeakSecret,
}: SecretsDeps): AppSecrets => {
  const inTurn = createTurns();

  /** By key. A map, because a key may be called "constructor". */
  const read = async (name: string): Promise<Map<string, unknown>> =>
    new Map(Object.entries(await readJsonObject(secretsFileOf(name, secretsRoot))));

  const write = async (name: string, secrets: ReadonlyMap<string, unknown>): Promise<void> => {
    await mkdir(secretsRoot, { recursive: true, mode: OWNER_ONLY });
    await writeJsonFile(secretsFileOf(name, secretsRoot), Object.fromEntries(secrets));
  };

  const save = async (app: string, key: string, value: string): Promise<void> => {
    const secrets = await read(app);
    const { encrypted, isWeak } = await cipher.encrypt(JSON.stringify({ app, key, value }));
    await write(app, secrets.set(key, encrypted));
    if (isWeak) onWeakSecret();
  };

  const load = async (name: string, key: string): Promise<string | null> => {
    const encrypted = (await read(name)).get(key);
    if (encrypted === undefined) return null;
    const { text, isOutdated } = await cipher.decrypt(z.string().parse(encrypted));
    const { app, key: savedKey, value } = secretSchema.parse(JSON.parse(text));
    if (app !== name || savedKey !== key) {
      throw new OfftabError('SECRET_UNAVAILABLE', "This secret isn't the app's. Save it again.");
    }
    if (isOutdated) await save(name, key, value);
    return value;
  };

  return {
    get: (name, key) => inTurn(name, () => load(name, key)),
    has: (name, key) => inTurn(name, async () => (await read(name)).has(key)),
    set: (name, key, value) => inTurn(name, () => save(name, key, value)),
    remove: (name, key) =>
      inTurn(name, async () => {
        const secrets = await read(name);
        if (secrets.delete(key)) await write(name, secrets);
      }),
  };
};
