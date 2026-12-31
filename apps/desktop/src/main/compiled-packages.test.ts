import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { isInCompiledPackage } from './compiled-packages';

let app: string;

beforeEach(async () => {
  app = await mkdtemp(join(tmpdir(), 'offtab-compiled-'));
});

afterEach(async () => {
  await rm(app, { recursive: true, force: true });
});

/** Adds a file to `node_modules`, and returns its path. */
const add = async (path: string, content = ''): Promise<string> => {
  const file = join(app, 'node_modules', path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
  return file;
};

const addOptional = (name: string, optional: string): Promise<string> =>
  add(`${name}/package.json`, JSON.stringify({ optionalDependencies: { [optional]: '1.0.0' } }));

it.each(['fast/prebuilds/linux-x64.node', 'fast/binding.gyp'])('finds %s', async (path) => {
  await add(path);
  expect(await isInCompiledPackage(await add('fast/lib/index.js'))).toBe(true);
});

it.each(['@img/fast-linux', 'fast/node_modules/fast-linux'])(
  'finds a compiled part in %s',
  async (folder) => {
    await addOptional('fast', folder.replace('fast/node_modules/', ''));
    await add(`${folder}/fast.node`);
    expect(await isInCompiledPackage(await add('fast/index.js'))).toBe(true);
  },
);

it('ignores compiled parts that belong to other packages', async () => {
  await add('fast/binding.gyp');
  await add('plain/node_modules/fast/fast.node');
  await addOptional('plain', 'not-installed');
  expect(await isInCompiledPackage(await add('plain/index.js'))).toBe(false);
});

it("ignores an app's own files", async () => {
  await add('fast/binding.gyp');
  expect(await isInCompiledPackage(join(app, 'src/backend/index.ts'))).toBe(false);
});
