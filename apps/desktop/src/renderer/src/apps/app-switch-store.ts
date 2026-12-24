import { create } from 'zustand';
import type { AppSummary } from '../../../shared/app-summary';
import { codeOf, messageOf } from '../ipc-error';
import { useAppsStore } from './apps-store';
import { useNavBadgeStore } from './nav-badge-store';

/** Only one is open at a time. */
export type AppDialog =
  | { readonly kind: 'review'; readonly app: AppSummary; readonly name: string }
  | { readonly kind: 'problem'; readonly app: AppSummary; readonly problems: readonly string[] };

interface AppSwitchState {
  readonly dialog: AppDialog | undefined;
  readonly setDialog: (dialog: AppDialog | undefined) => void;
  /** Folders of the apps being turned on or off. */
  readonly busyFolders: ReadonlySet<string>;
  /** Turns an app on or off. Opens a dialog if it needs a review, or if it fails. */
  readonly switchApp: (app: AppSummary, isOn: boolean) => Promise<void>;
}

const dialogFor = (error: unknown, app: AppSummary, name: string): AppDialog =>
  // Its permissions or hooks changed since the last review.
  codeOf(error) === 'APP_NEEDS_REVIEW'
    ? { kind: 'review', app, name }
    : { kind: 'problem', app, problems: [messageOf(error)] };

export const useAppSwitchStore = create<AppSwitchState>()((set) => ({
  dialog: undefined,
  setDialog: (dialog) => {
    set({ dialog });
  },
  busyFolders: new Set(),
  switchApp: async (app, isOn) => {
    const { name, folder } = app;
    if (name === null) return;
    if (app.state === 'new') {
      set({ dialog: { kind: 'review', app, name } });
      return;
    }
    set(({ busyFolders }) => ({ busyFolders: new Set(busyFolders).add(folder) }));
    try {
      await window.offtab.invoke(isOn ? 'apps.enable' : 'apps.disable', { name });
    } catch (error) {
      set({ dialog: dialogFor(error, app, name) });
    }
    await useAppsStore.getState().refresh();
    if (!isOn) useNavBadgeStore.getState().setBadge(name, 0);
    set(({ busyFolders }) => ({
      busyFolders: new Set([...busyFolders].filter((each) => each !== folder)),
    }));
  },
}));
