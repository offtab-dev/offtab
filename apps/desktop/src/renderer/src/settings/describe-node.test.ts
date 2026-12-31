import { expect, it } from 'vitest';
import { describeNodeStatus } from './describe-node';

const STATUS = {
  choice: 'automatic',
  node: { path: '~/bin/node', version: '24.14.0', source: 'nvm' },
  unusableVersion: null,
  isFileUnusable: false,
} as const;
const BUILT_IN = { ...STATUS.node, version: '24.24.0', source: 'built-in' } as const;

it('says which Node is used', () => {
  expect(describeNodeStatus(STATUS)).toBe('Node 24.14.0 from nvm');
  const node = { ...STATUS.node, source: 'computer' } as const;
  expect(describeNodeStatus({ ...STATUS, node })).toBe('Node 24.14.0 at ~/bin/node');
  expect(describeNodeStatus({ ...STATUS, node: BUILT_IN })).toBe('Built-in Node 24.24.0');
});

it("says why the user's own isn't used", () => {
  expect(describeNodeStatus({ ...STATUS, node: BUILT_IN, unusableVersion: '20.17.0' })).toBe(
    'Built-in Node 24.24.0. Yours is 20.17.0, and Offtab needs 22.18 or newer.',
  );
  expect(describeNodeStatus({ ...STATUS, choice: 'file', isFileUnusable: true })).toBe(
    "The chosen file can't be used. Using this instead: Node 24.14.0 from nvm",
  );
});
