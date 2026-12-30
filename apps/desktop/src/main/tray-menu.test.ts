import { expect, it, vi } from 'vitest';
import { trayMenu } from './tray-menu';

const actions = { open: vi.fn(), installUpdate: vi.fn(), quit: vi.fn() };

it('offers an update only when one is ready', () => {
  const labelsOf = (isUpdateReady: boolean) =>
    trayMenu(actions, isUpdateReady).flatMap(({ label }) => label ?? []);
  expect(labelsOf(false)).toEqual(['Open Offtab', 'Quit']);
  expect(labelsOf(true)).toEqual(['Open Offtab', 'Restart to update', 'Quit']);
});
