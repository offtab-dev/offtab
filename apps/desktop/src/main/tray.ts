import { app, Menu, nativeImage, shell, Tray } from 'electron';
import { releasePageOf } from '../shared/release-page';
import type { UpdateStatus } from '../shared/update-status';
import type { NotificationStore } from './notification-store';
import { resourcePath } from './resources';
import { trayMenu } from './tray-menu';
import type { TrayActions } from './tray-menu';
import type { Updater } from './updater';
import { watchUnread } from './watch-unread';

const trayIcon = (hasUnread: boolean): Electron.NativeImage => {
  const name = hasUnread ? 'trayUnread' : 'tray';
  // macOS uses a black "template" image so it adapts to light and dark menu bars.
  const file = process.platform === 'darwin' ? `${name}Template.png` : `${name}.png`;
  return nativeImage.createFromPath(resourcePath(file));
};

/** Adds a dot to the icon while anything is unread. */
const showUnread = (tray: Tray, hasUnread: boolean): void => {
  // A notification can still arrive while Offtab quits.
  if (!tray.isDestroyed()) tray.setImage(trayIcon(hasUnread));
};

const setMenu = (tray: Tray, actions: TrayActions, { state }: UpdateStatus): void => {
  // An update can still finish downloading while Offtab quits.
  if (tray.isDestroyed()) return;
  tray.setContextMenu(Menu.buildFromTemplate(trayMenu(actions, state)));
};

const openReleasePage = (status: UpdateStatus): void => {
  if (status.state === 'available') void shell.openExternal(releasePageOf(status.version));
};

/** Shows the icon, and keeps its dot and menu up to date. */
export const showTray = (
  open: () => void,
  notifications: NotificationStore,
  updater: Updater,
): Tray => {
  const tray = new Tray(trayIcon(false));
  tray.setToolTip('Offtab');
  // Windows and some Linux trays send clicks; AppIndicator trays only show the menu.
  tray.on('click', open);

  const actions: TrayActions = {
    open,
    installUpdate: () => void updater.install(),
    downloadUpdate: () => {
      openReleasePage(updater.getStatus());
    },
    quit: () => {
      app.quit();
    },
  };
  setMenu(tray, actions, updater.getStatus());
  updater.onChange((status) => {
    setMenu(tray, actions, status);
  });
  watchUnread(notifications, (hasUnread) => {
    showUnread(tray, hasUnread);
  });
  return tray;
};
