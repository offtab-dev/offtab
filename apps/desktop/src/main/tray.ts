import { join } from 'node:path';
import { Menu, nativeImage, Tray } from 'electron';

const RESOURCES_DIR = join(import.meta.dirname, '../../resources');

interface TrayActions {
  readonly open: () => void;
  readonly quit: () => void;
}

const trayIcon = (hasUnread: boolean): Electron.NativeImage => {
  const name = hasUnread ? 'trayUnread' : 'tray';
  // macOS uses a black "template" image so it adapts to light and dark menu bars.
  const file = process.platform === 'darwin' ? `${name}Template.png` : `${name}.png`;
  return nativeImage.createFromPath(join(RESOURCES_DIR, file));
};

export const createTray = ({ open, quit }: TrayActions): Tray => {
  const tray = new Tray(trayIcon(false));
  tray.setToolTip('Offtab');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Open Offtab', click: open },
      { type: 'separator' },
      { label: 'Quit', click: quit },
    ]),
  );
  // Windows and some Linux trays send clicks; AppIndicator trays only show the menu.
  tray.on('click', open);
  return tray;
};

/** Adds a dot to the icon while anything is unread. */
export const showUnread = (tray: Tray, hasUnread: boolean): void => {
  // A notification can still arrive while Offtab quits.
  if (!tray.isDestroyed()) tray.setImage(trayIcon(hasUnread));
};
