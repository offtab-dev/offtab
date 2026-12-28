import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonSchema } from '@offtab/manifest/json-schema';
import { parseManifest } from '@offtab/manifest/parse-manifest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from './create-app.ts';

const PACKAGES = join(import.meta.dirname, '../../../templates/starter/node_modules');

// Three programs run one after the other, which can be slow on a CI runner.
vi.setConfig({ testTimeout: 60_000 });

let apps: string;
let app: string;

beforeEach(async () => {
  apps = await mkdtemp(join(tmpdir(), 'offtab-guide-'));
  app = await createApp('rain-check', apps);
});

afterEach(async () => {
  await rm(apps, { recursive: true, force: true });
});

const readGuide = () => readFile(join(app, 'AGENTS.md'), 'utf8');

/** The files that the guide shows whole, by path. */
const filesIn = (guide: string): ReadonlyMap<string, string> =>
  new Map(
    [...guide.matchAll(/^```\w+ title="([^"]+)"\n(.*?)^```/gms)].map(([, path = '', code = '']) => [
      path,
      code,
    ]),
  );

/** Runs one of the packages' own programs with Node, and gives what it printed if it failed. */
const run = (program: string, ...args: readonly string[]): string => {
  const options = { cwd: app, encoding: 'utf8' } as const;
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [join('node_modules', program), ...args],
    options,
  );
  return status === 0 ? '' : stdout + stderr;
};

interface Schema {
  readonly properties?: Readonly<Record<string, Schema>>;
  readonly items?: Schema;
}

/** Fields the schema doesn't have. Offtab ignores them, so it wouldn't say so. */
const unknownFields = (value: unknown, { properties, items }: Schema): readonly string[] => {
  if (Array.isArray(value) && items) return value.flatMap((each) => unknownFields(each, items));
  if (typeof value !== 'object' || value === null || !properties) return [];
  return Object.entries(value).flatMap(([name, inner]) => {
    const field = properties[name];
    return field ? unknownFields(inner, field) : [name];
  });
};

it('has an app.json that Offtab accepts, with only fields it knows', async () => {
  const text = filesIn(await readGuide()).get('app.json') ?? '';
  expect(parseManifest(text)).toMatchObject({ ok: true });
  expect(unknownFields(JSON.parse(text), createJsonSchema() as Schema)).toEqual([]);
});

it('has an example that type-checks and builds', async () => {
  const guide = await readGuide();
  for (const [path, code] of filesIn(guide)) await writeFile(join(app, path), code);
  const [entry = ''] = /^entry: \{.*\},$/m.exec(guide) ?? [];
  const config = await readFile(join(app, 'vite.config.ts'), 'utf8');
  const changed = config.replace(/entry: \{.*?\},/, entry);
  expect(changed).not.toBe(config);
  await writeFile(join(app, 'vite.config.ts'), changed);
  await symlink(PACKAGES, join(app, 'node_modules'), 'junction');

  expect(run('typescript/bin/tsc')).toBe('');
  expect(run('vite/bin/vite.js', 'build')).toBe('');
  expect(run('vite/bin/vite.js', 'build', '--config', 'vite.backend.config.ts')).toBe('');
  const built = ['index.css', 'index.js', 'settings.js'];
  expect(await readdir(join(app, 'ui'))).toEqual(expect.arrayContaining(built));
});

it('reaches Claude Code too', async () => {
  expect(await readFile(join(app, 'CLAUDE.md'), 'utf8')).toBe('@AGENTS.md\n');
});
