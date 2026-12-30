import { expect, it } from 'vitest';
import type { UpdateStatus } from '../../../shared/update-status';
import { describeUpdate } from './describe-update';

const version = '0.2.0';

it.each<[UpdateStatus, object]>([
  [
    { state: 'idle', checkedAt: null },
    { button: 'Check for updates', action: 'check' },
  ],
  [{ state: 'checking' }, { text: 'Checking for updates…', button: 'Check for updates' }],
  [
    { state: 'downloading', version },
    { text: 'Downloading version 0.2.0…', button: 'Check for updates' },
  ],
  [
    { state: 'ready', version },
    {
      text: 'Version 0.2.0 is ready.',
      newVersion: version,
      button: 'Restart to update',
      action: 'install',
    },
  ],
  [
    { state: 'installing', version },
    { text: 'Stopping your apps…', button: 'Restart to update' },
  ],
  [
    { state: 'available', version },
    {
      text: 'Version 0.2.0 is available.',
      newVersion: version,
      button: 'Download',
      action: 'download',
    },
  ],
  [
    { state: 'failed' },
    { text: "Couldn't check for updates.", button: 'Try again', action: 'check' },
  ],
])('says what is happening and what to do: %o', (status, expected) => {
  expect(describeUpdate(status)).toEqual(expected);
});

it('says when it last checked', () => {
  const checkedAt = new Date(2026, 11, 30, 14, 5).getTime();
  expect(describeUpdate({ state: 'idle', checkedAt })?.text).toMatch(
    /^Up to date\. Checked at 0?[12]4?:05.*\.$/,
  );
});

it('says nothing when Offtab has no updates', () => {
  expect(describeUpdate({ state: 'off' })).toBeUndefined();
});
