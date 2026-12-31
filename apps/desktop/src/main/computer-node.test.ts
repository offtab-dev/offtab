import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { builtInNode, describeNode, findAppNode } from './computer-node';
import { probeNode } from './node-probe';
import type { ProbedNode } from './node-probe';

const FAKE_NVM = join(import.meta.dirname, '../../e2e/fake-nvm');
const logger = { info: vi.fn() };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

const make = (version: string, runsTypeScript = true): ProbedNode => ({
  path: `/real/${version}/node`,
  version,
  runsTypeScript,
});

/** Looks for nvm's Node, then two others, where only the ones in `found` work. */
const find = (found: Readonly<Record<string, ProbedNode>>) => {
  const places = [
    { source: 'nvm' as const, find: () => Promise.resolve(found.nvm && 'nvm') },
    { source: 'computer' as const, find: () => Promise.resolve('node') },
    { source: 'computer' as const, find: () => Promise.resolve('/usr/local/bin/node') },
  ];
  return findAppNode(logger, places, (program) => Promise.resolve(found[program]));
};

it("takes nvm's Node, then the first one that works", async () => {
  const node = make('22.18.0');
  const nvm = make('24.14.0');
  expect(await find({ nvm, node })).toEqual({
    node: { path: '/real/24.14.0/node', version: '24.14.0', source: 'nvm' },
    unusableVersion: null,
  });
  const other = { node: { path: node.path, version: '22.18.0', source: 'computer' } };
  expect(await find({ node })).toMatchObject(other);
  expect(await find({ '/usr/local/bin/node': node })).toMatchObject(other);
});

it("skips a Node that can't run TypeScript", async () => {
  const old = make('20.17.0', false);
  expect(await find({ nvm: old, node: make('24.0.0') })).toMatchObject({
    node: { version: '24.0.0' },
    unusableVersion: null,
  });
  expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('TypeScript'), old);
});

it('uses the built-in Node when there is no other', async () => {
  expect(await find({})).toEqual({ node: builtInNode(), unusableVersion: null });
  expect(await find({ node: make('20.17.0', false) })).toEqual({
    node: builtInNode(),
    unusableVersion: '20.17.0',
  });
});

it.skipIf(process.platform === 'win32')('asks nvm for its default Node', async () => {
  vi.stubEnv('NVM_DIR', FAKE_NVM);
  vi.stubEnv('OFFTAB_TEST_NODE', process.execPath);
  expect(await findAppNode(logger)).toMatchObject({
    node: { version: process.versions.node, source: 'nvm' },
  });
});

it("finds nothing when a program doesn't exist or isn't Node", async () => {
  expect(await probeNode('offtab-no-such-program')).toBeUndefined();
  expect(await probeNode('git')).toBeUndefined();
});

it('says which Node it is', () => {
  const node = { path: '/usr/bin/node', version: '24.14.0' };
  expect(describeNode({ ...node, source: 'nvm' })).toBe('Node 24.14.0 from nvm');
  expect(describeNode({ ...node, source: 'computer' })).toBe('Node 24.14.0 at /usr/bin/node');
  expect(describeNode({ ...node, source: 'built-in' })).toBe("Offtab's own Node 24.14.0");
});
