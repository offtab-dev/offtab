import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createApp } from './create-app.ts';

let apps: string;

beforeEach(async () => {
  apps = await mkdtemp(join(tmpdir(), 'offtab-new-app-'));
});

afterEach(async () => {
  await rm(apps, { recursive: true, force: true });
});

it('makes an app with its own name, and nothing built or installed', async () => {
  const folder = await createApp('rain-check', apps);
  expect(folder).toBe(join(apps, 'rain-check'));
  const read = (file: string) => readFile(join(folder, file), 'utf8');
  const manifest = manifestSchema.parse(JSON.parse(await read('app.json')));
  expect(manifest).toMatchObject({ name: 'rain-check', displayName: 'Rain check' });
  expect(JSON.parse(await read('package.json'))).toMatchObject({ name: 'rain-check' });
  expect(await read('README.md')).toMatch(/^# Rain check\n/);

  const files = await readdir(folder);
  expect(files).toContain('src');
  expect(await readdir(join(folder, 'src'))).toEqual(['backend', 'ui']);
  for (const name of ['node_modules', 'ui', 'backend']) expect(files).not.toContain(name);
});

it.each(['Rain Check', '../rain', '', '-rain', 'x'.repeat(65)])(
  'refuses the name "%s"',
  async (name) => {
    await expect(createApp(name, apps)).rejects.toThrow('The name');
    expect(await readdir(apps)).toEqual([]);
  },
);

it('leaves a folder that already exists alone', async () => {
  await mkdir(join(apps, 'rain-check'));
  await expect(createApp('rain-check', apps)).rejects.toThrow("There's already a folder");
  expect(await readdir(join(apps, 'rain-check'))).toEqual([]);
});
