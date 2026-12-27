import { homedir } from 'node:os';
import { dialog, shell } from 'electron';
import type { BrowserWindow } from 'electron';
import { OfftabError } from '../shared/errors';
import { shortenHome } from './apps-directory';
import type { AppsDirectory } from './apps-directory';
import { DATA_DIR } from './data-folder';
import type { IpcDispatcher } from './ipc-dispatcher';

interface FolderDeps {
  readonly appsDirectory: AppsDirectory;
  readonly changeAppsDirectory: (path: string) => Promise<void>;
  readonly window: BrowserWindow;
}

const openFolder = async (path: string): Promise<void> => {
  const problem = await shell.openPath(path);
  if (problem) throw new OfftabError('FOLDER_NOT_OPENED', problem);
};

/** The apps directory, and the folder with Offtab's data. */
export const handleFolders = (
  dispatcher: IpcDispatcher,
  { appsDirectory, changeAppsDirectory, window }: FolderDeps,
): void => {
  dispatcher.handle('appsDirectory.getStatus', async () => {
    const { state, path } = await appsDirectory.getStatus();
    return { state, path: shortenHome(path, homedir()) };
  });
  dispatcher.handle('appsDirectory.open', async () => {
    await openFolder((await appsDirectory.getStatus()).path);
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
  dispatcher.handle('appsDirectory.choose', ({ path }) => changeAppsDirectory(path));
  dispatcher.handle('dataFolder.getPath', () => ({ path: shortenHome(DATA_DIR, homedir()) }));
  dispatcher.handle('dataFolder.open', () => openFolder(DATA_DIR));
};
