import { expect, it, vi } from 'vitest';
import { trayMenu } from './tray-menu';

const actions = {
  open: vi.fn(),
  installUpdate: vi.fn(),
  downloadUpdate: vi.fn(),
  quit: vi.fn(),
};

it.each([
  ['downloading', []],
  ['ready', [{ label: 'Restart to update', click: actions.installUpdate }]],
  ['available', [{ label: 'Download update', click: actions.downloadUpdate }]],
] as const)('shows what the user can do about an update (%s)', (state, updateItems) => {
  expect(trayMenu(actions, state).filter(({ type }) => type !== 'separator')).toEqual([
    { label: 'Open Offtab', click: actions.open },
    ...updateItems,
    { label: 'Quit', click: actions.quit },
  ]);
});
