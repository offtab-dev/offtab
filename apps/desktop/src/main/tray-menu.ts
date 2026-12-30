import type { MenuItemConstructorOptions } from 'electron';
import type { UpdateStatus } from '../shared/update-status';

export interface TrayActions {
  readonly open: () => void;
  readonly installUpdate: () => void;
  readonly downloadUpdate: () => void;
  readonly quit: () => void;
}

const SEPARATOR: MenuItemConstructorOptions = { type: 'separator' };

const updateItems = (
  { installUpdate, downloadUpdate }: TrayActions,
  state: UpdateStatus['state'],
): MenuItemConstructorOptions[] => {
  if (state === 'ready') return [SEPARATOR, { label: 'Restart to update', click: installUpdate }];
  if (state === 'available')
    return [SEPARATOR, { label: 'Download update', click: downloadUpdate }];
  return [];
};

export const trayMenu = (
  actions: TrayActions,
  state: UpdateStatus['state'],
): MenuItemConstructorOptions[] => [
  { label: 'Open Offtab', click: actions.open },
  ...updateItems(actions, state),
  SEPARATOR,
  { label: 'Quit', click: actions.quit },
];
