import type { MenuItemConstructorOptions } from 'electron';

export interface TrayActions {
  readonly open: () => void;
  readonly installUpdate: () => void;
  readonly quit: () => void;
}

const SEPARATOR: MenuItemConstructorOptions = { type: 'separator' };

export const trayMenu = (
  { open, installUpdate, quit }: TrayActions,
  isUpdateReady: boolean,
): MenuItemConstructorOptions[] => {
  const update = [SEPARATOR, { label: 'Restart to update', click: installUpdate }];
  return [
    { label: 'Open Offtab', click: open },
    ...(isUpdateReady ? update : []),
    SEPARATOR,
    { label: 'Quit', click: quit },
  ];
};
