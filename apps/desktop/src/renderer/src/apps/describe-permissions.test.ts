import { expect, it } from 'vitest';
import { describePermissions } from './describe-permissions';

it('lists only what the app asks for, with each host', () => {
  const permissions = { notifications: true, storage: false, network: ['a.com', 'b.com'] };
  expect(describePermissions(permissions)).toEqual([
    'Send you notifications',
    'Connect to a.com',
    'Connect to b.com',
  ]);
});

it('never hides a permission it does not know', () => {
  expect(describePermissions({ camera: true, files: ['~/notes'] })).toEqual([
    'Other: camera',
    'Other: files',
  ]);
});
