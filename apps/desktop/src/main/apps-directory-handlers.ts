import { homedir } from 'node:os';
import { dialog, shell } from 'electron';
import type { BrowserWindow } from 'electron';
import { OfftabError } from '../shared/errors';
import { shortenHome } from './apps-directory';
import type { AppsDirectory } from './apps-directory';
import type { IpcDispatcher } from './ipc-dispatcher';

export const handleAppsDirectory = (
  dispatcher: IpcDispatcher,
  appsDirectory: AppsDirectory,
  window: BrowserWindow,
): void => {
  dispatcher.handle('appsDirectory.getStatus', async () => {
    const { state, path } = await appsDirectory.getStatus();
    return { state, path: shortenHome(path, homedir()) };
  });
  dispatcher.handle('appsDirectory.open', async () => {
    const { path } = await appsDirectory.getStatus();
    const problem = await shell.openPath(path);
    if (problem) throw new OfftabError('APPS_DIRECTORY_NOT_OPENED', problem);
  });
  dispatcher.handle('appsDirectory.browse', async () => {
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: 'Choose your apps directory',
      defaultPath: homedir(),
      properties: ['openDirectory', 'createDirectory'],
    });
    const path = filePaths[0];
    return { path: path === undefined ? null : shortenHome(path, homedir()) };
  });
  dispatcher.handle('appsDirectory.choose', ({ path }) => appsDirectory.choose(path));
};
