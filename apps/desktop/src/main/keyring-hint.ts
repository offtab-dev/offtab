import { dialog } from 'electron';
import type { AppStateStore } from './app-state';

const showKeyringHint = async (): Promise<void> => {
  await dialog.showMessageBox({
    type: 'warning',
    message: 'Secrets are only weakly protected',
    detail:
      "Offtab couldn't find a keyring, such as GNOME Keyring or KWallet. Any program that can read " +
      'your files can read the passwords and tokens that apps save. Set up a keyring, then restart ' +
      'Offtab.',
  });
};

/** Only happens on Linux. Doesn't wait for the user to close it. */
export const showKeyringHintOnce = (store: AppStateStore): void => {
  if (store.get().hasShownKeyringHint) return;
  store.update({ hasShownKeyringHint: true });
  void showKeyringHint();
};
