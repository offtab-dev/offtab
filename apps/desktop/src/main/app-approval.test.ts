import { expect, it } from 'vitest';
import type { AppApproval } from '../shared/app-approval';
import { isCovered } from './app-approval';

const APPROVED: AppApproval = {
  permissions: { storage: true, notifications: false, network: ['a.com', 'b.com'] },
  hooks: { onEnable: 'node setup.js' },
};

it.each<[string, Partial<AppApproval>]>([
  ['the same', {}],
  ['fewer permissions', { permissions: { storage: false, network: ['b.com'] } }],
  ['no commands', { hooks: {} }],
])('covers %s', (_, changes) => {
  expect(isCovered(APPROVED, { ...APPROVED, ...changes })).toBe(true);
});

it.each<[string, Partial<AppApproval>]>([
  ['a new permission', { permissions: { notifications: true } }],
  ['a new host', { permissions: { network: ['a.com', 'c.com'] } }],
  ['a permission Offtab does not know', { permissions: { constructor: true } }],
  ['a changed command', { hooks: { onEnable: 'node other.js' } }],
  ['a new command', { hooks: { onEnable: 'node setup.js', onUpdate: 'node setup.js' } }],
])("doesn't cover %s", (_, changes) => {
  expect(isCovered(APPROVED, { ...APPROVED, ...changes })).toBe(false);
});
