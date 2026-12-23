import { Menu } from 'electron';
import type { MenuItemConstructorOptions } from 'electron';

const macMenu: MenuItemConstructorOptions[] = [
  { role: 'appMenu' },
  { role: 'editMenu' },
  { role: 'viewMenu' },
  { role: 'windowMenu' },
];

// Never shown: the window has no frame. It holds the keyboard shortcuts. Windows has no
// quit shortcut by default, so set Ctrl+Q there too.
const otherMenu: MenuItemConstructorOptions[] = [
  { label: 'File', submenu: [{ role: 'quit', accelerator: 'CommandOrControl+Q' }] },
  { role: 'editMenu' },
  { role: 'viewMenu' },
];

/** Replaces Electron's default menu, which links to Electron's own help pages. */
export const setAppMenu = (): void => {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate(process.platform === 'darwin' ? macMenu : otherMenu),
  );
};
