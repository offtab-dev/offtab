import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { resolveAppUiFile } from './app-ui-files';

let root: string;
let app: string;

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'offtab-app-ui-')));
  app = join(root, 'hello');
  await mkdir(join(app, 'ui', 'assets'), { recursive: true });
  await mkdir(join(app, 'ui-private'));
  for (const file of ['app.json', 'ui/index.js', 'ui/assets/a b.css', 'ui-private/key.txt']) {
    await writeFile(join(app, file), '');
  }
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const resolveUrl = (url: string, folder = app) =>
  resolveAppUiFile(new URL(url), (name) => (name === 'hello' ? folder : undefined));

it('finds files in the ui folder', async () => {
  const ui = join(app, 'ui');
  expect(await resolveUrl('offtab://apps/hello/ui/index.js')).toBe(join(ui, 'index.js'));
  expect(await resolveUrl('offtab://apps/hello/ui/assets/a%20b.css?v=1')).toBe(
    join(ui, 'assets', 'a b.css'),
  );
  expect(await resolveUrl('offtab://apps/hello/ui@1f-0/index.js')).toBe(join(ui, 'index.js'));
});

it.each([
  'offtab://apps/other/ui/index.js',
  'offtab://apps/hello/app.json',
  'offtab://apps/hello/ui/',
  'offtab://apps/hello/ui/missing.js',
  'offtab://apps/hello/ui/../app.json',
  'offtab://apps/hello/ui/%2e%2e/app.json',
  'offtab://apps/hello/ui@1f-0/%2e%2e%2fapp.json',
  'offtab://apps/hello/ui-private/key.txt',
  'offtab://apps/hello/ui/%2e%2e%2fapp.json',
  'offtab://apps/hello/ui/..%5capp.json',
  'offtab://apps/hello/ui/..%2fui-private%2fkey.txt',
  'offtab://apps/hello/ui/index.js%00.css',
  'offtab://apps/hello/ui/%E0%A4%A',
])('finds nothing for %s', async (url) => {
  expect(await resolveUrl(url)).toBeUndefined();
});

it('works for an app folder that is a symlink', async () => {
  const link = join(root, 'link');
  await symlink(app, link, 'junction');
  expect(await resolveUrl('offtab://apps/hello/ui/index.js', link)).toBe(
    join(app, 'ui', 'index.js'),
  );
});

it('refuses symlinks that lead out of the ui folder', async () => {
  await symlink(join(app, 'ui-private'), join(app, 'ui', 'link'), 'junction');
  expect(await resolveUrl('offtab://apps/hello/ui/link/key.txt')).toBeUndefined();
});

it('refuses a ui folder that is really outside the app', async () => {
  const outside = join(root, 'outside');
  await mkdir(join(outside, 'secrets'), { recursive: true });
  await writeFile(join(outside, 'secrets', 'key.txt'), '');
  const other = join(root, 'other');
  await mkdir(other);
  await symlink(join(outside, 'secrets'), join(other, 'ui'), 'junction');
  expect(await resolveUrl('offtab://apps/hello/ui/key.txt', other)).toBeUndefined();
});
