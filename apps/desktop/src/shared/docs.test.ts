import { existsSync } from 'node:fs';
import { glob, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { ipcContract } from './ipc-contract';

const ROOT = join(import.meta.dirname, '../../../..');
const PAGES = ['README.md', 'CONTRIBUTING.md', 'docs/*.md', 'examples/*/README.md'];

const read = (path: string): Promise<string> => readFile(join(ROOT, path), 'utf8');

const allMatches = (text: string, pattern: RegExp): readonly string[] =>
  [...text.matchAll(pattern)].map(([, found = '']) => found);

/** Names from `export { ... }` and `export const ...`. A component's props go by its own name. */
const exportsOf = (code: string): readonly string[] => {
  const lists = allMatches(code, /^export (?:type )?\{([^}]*)\}/gm);
  const listed = lists.flatMap((list) => list.split(',').map((name) => name.trim()));
  const declared = allMatches(code, /^export (?:const|interface|type) (\w+)/gm);
  return [...listed, ...declared].filter(Boolean).map((name) => name.replace(/Props$/, ''));
};

const pythonExportsOf = (code: string): readonly string[] => {
  const [list = ''] = allMatches(code, /^__all__ = \[([^\]]*)\]/gm);
  return allMatches(list, /"(\w+)"/g);
};

/** The names that a page never shows as code, such as `notify(...)` or `offtab.OfftabError`. */
const missingFrom = (page: string, names: readonly string[]): readonly string[] =>
  names.filter((name) => !new RegExp(`\`(?:offtab\\.)?${name}\\b`).test(page));

/** As GitHub makes them. */
const anchorOf = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\w\- ]/g, '')
    .replaceAll(' ', '-');

const withoutCode = (markdown: string): string => markdown.replace(/^```.*?^```/gms, '');

const isBroken = async (page: string, link: string): Promise<boolean> => {
  const [path = '', anchor] = link.split('#');
  const file = path === '' ? page : resolve(dirname(page), path);
  if (!existsSync(file)) return true;
  if (anchor === undefined || !file.endsWith('.md')) return false;
  const headings = allMatches(withoutCode(await readFile(file, 'utf8')), /^#+ (.*)$/gm);
  return !headings.map(anchorOf).includes(anchor);
};

it('describes everything in the page SDK', async () => {
  const names = exportsOf(await read('packages/app-sdk/src/index.ts'));
  expect(names).toContain('useTheme');
  expect(missingFrom(await read('docs/app-sdk.md'), names)).toEqual([]);
});

it('describes everything in the backend SDK, in both languages', async () => {
  const node = exportsOf(await read('packages/client-node/src/offtab.mts'));
  const python = pythonExportsOf(await read('packages/client-py/offtab/__init__.py'));
  const calls = Object.keys(ipcContract).filter((channel) => channel.startsWith('app.'));
  expect(node).toContain('setBadge');
  expect(python).toContain('set_badge');
  const page = await read('docs/backend-sdk.md');
  expect(missingFrom(page, [...node, ...python, ...calls])).toEqual([]);
});

it('only names calls that exist in the guide for AI tools', async () => {
  const guide = await read('templates/starter/AGENTS.md');
  const sdk = await read('packages/app-sdk/src/index.ts');
  const node = await read('packages/client-node/src/offtab.mts');
  const python = await read('packages/client-py/offtab/__init__.py');
  const context = [];
  for (const part of ['context', 'network', 'notifications', 'secrets', 'storage']) {
    context.push(await read(`packages/app-sdk/src/app-${part}.ts`));
  }
  const members = allMatches(context.join('\n'), /^ {2}readonly (\w+):/gm);
  const known = [...exportsOf(sdk), ...exportsOf(node), ...pythonExportsOf(python), ...members];

  const called = allMatches(guide, /`(?:offtab\.)?(\w+)\(/g);
  const components = allMatches(guide, /^\| `([A-Z]\w+)` /gm);
  expect(called).toContain('useStorage');
  expect(components).toContain('SettingsSecret');
  const props = ['onChange'];
  const unknown = [...called, ...components].filter((name) => ![...known, ...props].includes(name));
  expect(unknown).toEqual([]);
  // It says that it lists everything.
  const isListed = (name: string) => [...called, ...components].includes(name);
  const hooks = exportsOf(sdk).filter((name) => name.startsWith('use'));
  expect(hooks.filter((name) => !isListed(name))).toEqual([]);
});

it('has no broken links between pages', async () => {
  const broken: string[] = [];
  for await (const path of glob(PAGES, { cwd: ROOT })) {
    const page = join(ROOT, path);
    const links = allMatches(
      withoutCode(await readFile(page, 'utf8')),
      /\]\((?!https?:)([^)\s]+)\)/g,
    );
    for (const link of links) {
      if (await isBroken(page, link)) broken.push(`${path}: ${link}`);
    }
  }
  expect(broken).toEqual([]);
});
