import { safeStorage } from 'electron';
import { OfftabError } from '../shared/errors';

/**
 * How encrypted text starts on Linux when there's no keyring. Electron then uses a key that's the
 * same on every computer. `getSelectedStorageBackend` can still name a keyring it couldn't reach.
 */
const FIXED_KEY_PREFIX = 'v10';

export interface SecretCipher {
  /** `isWeak` means anyone who can read the text can decrypt it. */
  readonly encrypt: (text: string) => Promise<{ encrypted: string; isWeak: boolean }>;
  /** `isOutdated` means there's now a better key, so the text should be encrypted again. */
  readonly decrypt: (encrypted: string) => Promise<{ text: string; isOutdated: boolean }>;
}

/** Encrypts with a key that the system's keychain keeps. */
export const secretCipher: SecretCipher = {
  encrypt: async (text) => {
    try {
      const bytes = await safeStorage.encryptStringAsync(text);
      const prefix = bytes.toString('latin1', 0, FIXED_KEY_PREFIX.length);
      const isWeak = process.platform === 'linux' && prefix === FIXED_KEY_PREFIX;
      return { encrypted: bytes.toString('base64'), isWeak };
    } catch (cause) {
      const message = "Offtab can't use this computer's keychain, so the secret wasn't saved.";
      throw new OfftabError('SECRET_UNAVAILABLE', message, { cause });
    }
  },
  decrypt: async (encrypted) => {
    try {
      const bytes = Buffer.from(encrypted, 'base64');
      const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(bytes);
      return { text: result, isOutdated: shouldReEncrypt };
    } catch (cause) {
      const message = "Offtab can't decrypt this secret. Unlock your keychain, or save it again.";
      throw new OfftabError('SECRET_UNAVAILABLE', message, { cause });
    }
  },
};
