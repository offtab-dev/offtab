import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonSchema } from '@offtab/manifest/json-schema';
import { parseManifest } from '@offtab/manifest/parse-manifest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from './create-app.ts';

const PACKAGES = join(import.meta.dirname, '../../../templates/starter/node_modules');

// Type-checking can be slow on a CI runner.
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

/** Gives what the type-checker says about the app, or nothing if it's all right. */
const typecheck = (): string => {
  const program = join('node_modules', 'typescript/bin/tsc');
  const { status, stdout, stderr } = spawnSync(process.execPath, [program], {
    cwd: app,
    encoding: 'utf8',
  });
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

it('has an example that type-checks', async () => {
  const guide = await readGuide();
  for (const [path, code] of filesIn(guide)) await writeFile(join(app, path), code);
  await symlink(PACKAGES, join(app, 'node_modules'), 'junction');

  expect(typecheck()).toBe('');
});

it('reaches Claude Code too', async () => {
  expect(await readFile(join(app, 'CLAUDE.md'), 'utf8')).toBe('@AGENTS.md\n');
});
