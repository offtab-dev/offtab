import { create } from 'zustand';
import type { AppSummary } from '../../../shared/app-summary';
import type { BackendStatus } from '../../../shared/backend-status';
import { useAppSwitchStore } from '../apps/app-switch-store';
import { messageOf } from '../ipc-error';

export type BackendAction = 'start' | 'stop' | 'restart';

interface BackendsState {
  /** By app name. Only has apps that are on and have a backend. */
  readonly statuses: Readonly<Partial<Record<string, BackendStatus>>>;
  readonly refresh: () => Promise<void>;
  /** Opens a dialog if it fails. */
  readonly control: (app: AppSummary, action: BackendAction) => Promise<void>;
}

export const useBackendsStore = create<BackendsState>()((set, get) => ({
  statuses: {},
  refresh: async () => {
    const { statuses } = await window.offtab.invoke('backends.getStatuses');
    set({ statuses });
  },
  control: async (app, action) => {
    const { name } = app;
    if (name === null) return;
    try {
      const done = window.offtab.invoke(`backends.${action}`, { name });
      // Stopping can take a few seconds, so this shows that it has begun.
      await get().refresh();
      await done;
    } catch (error) {
      const problems = [messageOf(error)];
      useAppSwitchStore.getState().setDialog({ kind: 'problem', app, problems });
    }
    await get().refresh();
  },
}));
