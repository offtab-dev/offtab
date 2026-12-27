import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAppSecrets } from './app-secrets';
import type { SecretCipher } from './secret-cipher';

const onWeakSecret = vi.fn();
let secretsRoot: string;

/** Text that starts with 1 was encrypted with the first key, and so on. */
const cipherWithKey = (current: number, isWeak = false): SecretCipher => ({
  encrypt: (text) => {
    const encrypted = String(current) + Buffer.from(text).toString('base64');
    return Promise.resolve({ encrypted, isWeak });
  },
  decrypt: (encrypted) => {
    const text = Buffer.from(encrypted.slice(1), 'base64').toString();
    return Promise.resolve({ text, isOutdated: !encrypted.startsWith(String(current)) });
  },
});

const create = (cipher = cipherWithKey(1)) =>
  createAppSecrets({ cipher, secretsRoot, onWeakSecret });
const readFileOf = (name: string) => readFile(join(secretsRoot, `${name}.json`), 'utf8');

beforeEach(async () => {
  onWeakSecret.mockClear();
  secretsRoot = await mkdtemp(join(tmpdir(), 'offtab-secrets-'));
});

afterEach(async () => {
  await rm(secretsRoot, { recursive: true, force: true });
});

it('keeps secrets encrypted, and lets the app read, replace and delete them', async () => {
  const secrets = create();
  expect(await secrets.get('hello', 'constructor')).toBeNull();
  await Promise.all([secrets.set('hello', 'token', 'old'), secrets.set('hello', 'other', 'Zoë')]);
  await secrets.set('hello', 'token', 'ghp_123');
  expect(await readFileOf('hello')).not.toContain('ghp_123');

  const reopened = create();
  expect(await reopened.get('hello', 'token')).toBe('ghp_123');
  expect(await reopened.get('hello', 'other')).toBe('Zoë');
  await reopened.remove('hello', 'token');
  expect(await reopened.has('hello', 'token')).toBe(false);
  expect(await reopened.has('hello', 'other')).toBe(true);
  expect(onWeakSecret).not.toHaveBeenCalled();
});

it("does not give an app another app's secret, even from a copy of its file", async () => {
  const secrets = create();
  await secrets.set('hello', 'token', 'ghp_123');
  expect(await secrets.get('other', 'token')).toBeNull();
  await copyFile(join(secretsRoot, 'hello.json'), join(secretsRoot, 'other.json'));
  await expect(secrets.get('other', 'token')).rejects.toMatchObject({ code: 'SECRET_UNAVAILABLE' });
});

it('encrypts a secret again when there is a better key', async () => {
  await create(cipherWithKey(1, true)).set('hello', 'token', 'ghp_123');
  expect(onWeakSecret).toHaveBeenCalledOnce();
  const secrets = create(cipherWithKey(2));
  expect(await secrets.get('hello', 'token')).toBe('ghp_123');
  expect(JSON.parse(await readFileOf('hello'))).toEqual({
    token: expect.stringMatching(/^2/) as unknown,
  });
  expect(await secrets.get('hello', 'token')).toBe('ghp_123');
});
