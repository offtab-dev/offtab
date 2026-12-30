import { spawn } from 'node:child_process';
import { app, dialog } from 'electron';

const openAgain = (): void => {
  const { APPIMAGE } = process.env;
  if (APPIMAGE === undefined) {
    app.relaunch();
    return;
  }
  // `relaunch` needs a program inside the AppImage, which goes when it closes. So this one opens
  // before Offtab has closed, and would quit if it saw it.
  app.releaseSingleInstanceLock();
  spawn(APPIMAGE, { detached: true, stdio: 'ignore' }).unref();
};

/** Opens this version again after an update fails, because its apps have stopped. */
export const restartAfterFailure = async (): Promise<void> => {
  await dialog.showMessageBox({
    type: 'error',
    message: "Offtab couldn't update",
    detail: 'It will open again without the update.',
    buttons: ['Open again'],
  });
  openAgain();
  app.quit();
};
