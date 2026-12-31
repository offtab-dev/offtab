import { homedir } from 'node:os';
import { dialog } from 'electron';
import type { BrowserWindow } from 'electron';
import type { NodeStatus } from '../shared/node-status';
import { shortenHome } from './apps-directory';
import type { IpcDispatcher } from './ipc-dispatcher';
import type { NodeSetting } from './node-setting';

const forDisplay = ({ node, ...status }: NodeStatus): NodeStatus => ({
  ...status,
  node: { ...node, path: shortenHome(node.path, homedir()) },
});

export const handleNode = (
  dispatcher: IpcDispatcher,
  setting: Pick<NodeSetting, 'refresh' | 'choose' | 'chooseFile'>,
  window: BrowserWindow,
): void => {
  dispatcher.handle('node.getStatus', async () => forDisplay(await setting.refresh()));
  dispatcher.handle('node.choose', async ({ choice }) => forDisplay(await setting.choose(choice)));
  // The path comes from the user, never from a page, because Offtab runs the file.
  dispatcher.handle('node.chooseFile', async () => {
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: 'Choose a Node program',
      defaultPath: homedir(),
      // Such as `~/.nvm`.
      properties: ['openFile', 'showHiddenFiles'],
    });
    const [file] = filePaths;
    const status = file === undefined ? setting.refresh() : setting.chooseFile(file);
    return forDisplay(await status);
  });
};
