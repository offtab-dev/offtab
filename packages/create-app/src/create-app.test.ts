import { cp, mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createApp } from './create-app.ts';

const REPO = join(import.meta.dirname, '../../..');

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
  expect(await readdir(apps)).toEqual(['rain-check']);
});

it('keeps the name that people see as it was typed', async () => {
  const displayName = 'Zoë\'s "rain" $& check';
  const folder = await createApp('rain-check', apps, { displayName });
  const manifest: unknown = JSON.parse(await readFile(join(folder, 'app.json'), 'utf8'));
  expect(manifest).toMatchObject({ name: 'rain-check', displayName });
});

it("asks for this version of Offtab's packages", async () => {
  const readPackage = async (folder: string) =>
    JSON.parse(await readFile(join(folder, 'package.json'), 'utf8')) as {
      readonly version: string;
      readonly devDependencies: Readonly<Record<string, string>>;
    };
  const { devDependencies } = await readPackage(await createApp('rain-check', apps));
  const appSdk = await readPackage(join(REPO, 'packages/app-sdk'));
  const nodeClient = await readPackage(join(REPO, 'packages/client-node'));
  expect(devDependencies).toMatchObject({
    '@offtab/app-sdk': appSdk.version,
    offtab: nodeClient.version,
  });
  expect(Object.values(devDependencies).join()).not.toContain('workspace');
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

it('leaves nothing behind when it fails, and works the next time', async () => {
  const template = join(apps, '.template');
  await cp(join(REPO, 'templates/starter/src'), join(template, 'src'), { recursive: true });
  await expect(createApp('rain-check', apps, { template })).rejects.toThrow('app.json');
  expect(await readdir(apps)).toEqual(['.template']);

  await createApp('rain-check', apps);
  expect(await readdir(apps)).toEqual(['.template', 'rain-check']);
});

it('replaces what an earlier try left behind', async () => {
  await mkdir(join(apps, '.rain-check.offtab-new/old'), { recursive: true });
  const folder = await createApp('rain-check', apps);
  expect(await readdir(apps)).toEqual(['rain-check']);
  expect(await readdir(folder)).not.toContain('old');
});
