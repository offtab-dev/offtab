import { useState } from 'react';
import type { AppSummary } from '../../../shared/app-summary';
import { codeOf, messageOf } from '../ipc-error';
import { useAppsStore } from './apps-store';

/** The dialog on Manage apps. Only one is open at a time. */
export type AppDialog =
  | { readonly kind: 'review'; readonly app: AppSummary; readonly name: string }
  | { readonly kind: 'problem'; readonly app: AppSummary; readonly problems: readonly string[] };

/** Turns apps on and off, and says which dialog that leads to. */
export const useAppSwitch = () => {
  const refresh = useAppsStore((state) => state.refresh);
  const [dialog, setDialog] = useState<AppDialog>();
  /** Folders of the apps whose hooks are running. */
  const [busyFolders, setBusyFolders] = useState<ReadonlySet<string>>(new Set());

  const change = async (app: AppSummary, name: string, isOn: boolean): Promise<void> => {
    setBusyFolders((busy) => new Set(busy).add(app.folder));
    try {
      await window.offtab.invoke(isOn ? 'apps.enable' : 'apps.disable', { name });
    } catch (error) {
      // Its permissions or hooks changed since the last review.
      if (codeOf(error) === 'APP_NEEDS_REVIEW') setDialog({ kind: 'review', app, name });
      else setDialog({ kind: 'problem', app, problems: [messageOf(error)] });
    }
    await refresh();
    setBusyFolders((busy) => new Set([...busy].filter((folder) => folder !== app.folder)));
  };

  const switchApp = (app: AppSummary, isOn: boolean): void => {
    if (app.name === null) return;
    if (app.state === 'new') setDialog({ kind: 'review', app, name: app.name });
    else void change(app, app.name, isOn);
  };

  return { dialog, setDialog, busyFolders, switchApp };
};
