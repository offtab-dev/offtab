import { app, dialog, shell } from 'electron';

const HELP_URL =
  'https://github.com/offtab-dev/offtab/blob/main/docs/install.md#if-the-appimage-doesnt-start';

/**
 * Whether Chromium's sandbox is off for the whole app. The AppImage's launcher turns it off, without
 * saying so, where Linux doesn't let it make a sandbox. Apps' pages would then run unprotected.
 */
export const isSandboxOff = (): boolean => app.commandLine.hasSwitch('no-sandbox');

/** Says why Offtab won't start. */
export const explainSandbox = async (): Promise<void> => {
  const { response } = await dialog.showMessageBox({
    type: 'error',
    message: "Offtab can't start safely",
    detail:
      'This system blocks the sandbox that Offtab needs. Install the .deb or .rpm package instead, ' +
      'or allow the sandbox for this file.',
    buttons: ['Show me how', 'Quit'],
    cancelId: 1,
  });
  if (response === 0) await shell.openExternal(HELP_URL);
};
