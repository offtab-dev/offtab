import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { UsableApp } from './app-catalogue';
import { createAppStorage } from './app-storage';

const SCHEMA = {
  properties: { team: { type: 'string', default: 'Everton' }, minutes: { type: 'integer' } },
};
const APP = { manifest: { setup: { configSchema: SCHEMA } } } as unknown as UsableApp;
const catalogue = { find: (name: string) => (name === 'gone' ? undefined : APP) };

let dataRoot: string;
const create = () => createAppStorage({ catalogue, dataRoot });

beforeEach(async () => {
  dataRoot = await mkdtemp(join(tmpdir(), 'offtab-storage-'));
});

afterEach(async () => {
  await rm(dataRoot, { recursive: true, force: true });
});

it('replaces the config, and only fills in defaults when it is read', async () => {
  const storage = create();
  expect(await storage.getConfig('hello')).toEqual({ team: 'Everton' });
  await storage.setConfig('hello', { team: 'Leeds', minutes: 5 });
  await storage.setConfig('hello', { minutes: 2 });
  expect(await create().getConfig('hello')).toEqual({ team: 'Everton', minutes: 2 });
  const file = await readFile(join(dataRoot, 'hello', 'config.json'), 'utf8');
  expect(JSON.parse(file)).toEqual({ minutes: 2 });
});

it('refuses a config that does not match the schema, and keeps the old one', async () => {
  const storage = create();
  await storage.setConfig('hello', { minutes: 5 });
  await expect(storage.setConfig('hello', { minutes: 'five', team: 8 })).rejects.toMatchObject({
    code: 'INVALID_CONFIG',
    message: 'team: must be text in quotes; minutes: must be a number',
  });
  expect(await storage.getConfig('hello')).toMatchObject({ minutes: 5 });
});

it('needs a working app.json for the config, but not for data', async () => {
  const storage = create();
  await expect(storage.getConfig('gone')).rejects.toMatchObject({ code: 'APP_UNAVAILABLE' });
  await storage.setData('gone', 'notes', [1]);
  expect(await storage.getData('gone', 'notes')).toEqual([1]);
});

it("keeps every change made at once, and each app's data apart", async () => {
  const storage = create();
  const keys = ['a', 'b', 'c', 'constructor', '__proto__'];
  expect(await storage.getData('hello', 'constructor')).toBeNull();
  await Promise.all(keys.map((key) => storage.setData('hello', key, { key })));
  await storage.deleteData('hello', 'b');
  const saved = create();
  const values = await Promise.all(keys.map((key) => saved.getData('hello', key)));
  const expected = keys.map((key) => (key === 'b' ? null : { key }));
  expect(values).toEqual(expected);
  expect(await saved.getData('other', 'a')).toBeNull();
});

it('ignores a write that was cut short', async () => {
  await create().setData('hello', 'notes', ['kept']);
  await writeFile(join(dataRoot, 'hello', `data.json.${String(process.pid)}.tmp`), '{ "no');
  const storage = create();
  expect(await storage.getData('hello', 'notes')).toEqual(['kept']);
  await storage.setData('hello', 'more', 1);
  expect(await storage.getData('hello', 'notes')).toEqual(['kept']);
});

it.each(['{ "notes": ', '[]'])('never overwrites the damaged file %j', async (text) => {
  const file = join(dataRoot, 'hello', 'data.json');
  await mkdir(join(dataRoot, 'hello'));
  await writeFile(file, text);
  const storage = create();
  await expect(storage.setData('hello', 'a', 1)).rejects.toMatchObject({ code: 'DATA_CORRUPT' });
  expect(await readFile(file, 'utf8')).toBe(text);
  await rm(file);
  await storage.setData('hello', 'a', 1);
  expect(await storage.getData('hello', 'a')).toBe(1);
});
