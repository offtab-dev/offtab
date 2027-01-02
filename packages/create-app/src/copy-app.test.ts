import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { copyApp } from './copy-app.ts';

const EXAMPLES = join(import.meta.dirname, '../../../examples');

let apps: string;

beforeEach(async () => {
  apps = await mkdtemp(join(tmpdir(), 'offtab-copy-app-'));
});

afterEach(async () => {
  await rm(apps, { recursive: true, force: true });
});

const copyExample = (name: string): Promise<string> =>
  copyApp(join(EXAMPLES, name), { name, appsDirectory: apps });

it.each(['umbrella', 'sports-news', 'merge-ready', 'focus-timer', 'corkboard'])(
  "copies %s, without anything that's only in this repo",
  async (name) => {
    const folder = await copyExample(name);
    expect(folder).toBe(join(apps, name));
    expect(await readdir(folder)).not.toContain('node_modules');
    for (const file of ['package.json', 'README.md']) {
      const text = await readFile(join(folder, file), 'utf8');
      expect(text).not.toContain('workspace:');
      expect(text).not.toContain('../');
    }
  },
);

it('leaves out built pages and backends, but not ones that are the source', async () => {
  expect(await readdir(await copyExample('focus-timer'))).toContain('ui');
  const files = await readdir(await copyExample('sports-news'));
  expect(files).toContain('src');
  expect(files).not.toContain('ui');
  expect(files).not.toContain('backend');
});
