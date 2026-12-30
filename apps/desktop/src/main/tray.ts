import { Menu, nativeImage, Tray } from 'electron';
import { resourcePath } from './resources';
import { trayMenu } from './tray-menu';
import type { TrayActions } from './tray-menu';

const trayIcon = (hasUnread: boolean): Electron.NativeImage => {
  const name = hasUnread ? 'trayUnread' : 'tray';
  // macOS uses a black "template" image so it adapts to light and dark menu bars.
  const file = process.platform === 'darwin' ? `${name}Template.png` : `${name}.png`;
  return nativeImage.createFromPath(resourcePath(file));
};

/** Shows the menu, with an item for an update once one is ready. */
export const setTrayMenu = (tray: Tray, actions: TrayActions, isUpdateReady: boolean): void => {
  // An update can still finish downloading while Offtab quits.
  if (tray.isDestroyed()) return;
  tray.setContextMenu(Menu.buildFromTemplate(trayMenu(actions, isUpdateReady)));
};

export const createTray = (actions: TrayActions): Tray => {
  const tray = new Tray(trayIcon(false));
  tray.setToolTip('Offtab');
  setTrayMenu(tray, actions, false);
  // Windows and some Linux trays send clicks; AppIndicator trays only show the menu.
  tray.on('click', actions.open);
  return tray;
};

/** Adds a dot to the icon while anything is unread. */
export const showUnread = (tray: Tray, hasUnread: boolean): void => {
  // A notification can still arrive while Offtab quits.
  if (!tray.isDestroyed()) tray.setImage(trayIcon(hasUnread));
};
