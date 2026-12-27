import { expect, it } from 'vitest';
import { describePermissions } from './describe-permissions';

it('lists only what the app asks for, with the hosts', () => {
  const permissions = { notifications: true, storage: false, network: ['a.com', 'b.com'] };
  expect(describePermissions(permissions)).toEqual([
    { name: 'notifications', label: 'Send you notifications' },
    { name: 'network', label: 'Connect to the internet', detail: 'a.com, b.com' },
  ]);
  expect(describePermissions({ network: [] })).toEqual([]);
});

it('never hides a permission it does not know', () => {
  expect(describePermissions({ camera: true, files: ['~/notes'] })).toEqual([
    { name: null, label: 'Other: camera' },
    { name: null, label: 'Other: files' },
  ]);
});
