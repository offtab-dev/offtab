import { create } from 'zustand';
import type { UpdateStatus } from '../../../shared/update-status';

interface UpdatesState {
  readonly status: UpdateStatus;
  readonly refresh: () => Promise<void>;
  /** Stops every app, installs the update and opens Offtab again. */
  readonly install: () => Promise<void>;
}

export const useUpdatesStore = create<UpdatesState>()((set, get) => ({
  status: { state: 'off' },
  refresh: async () => {
    set({ status: await window.offtab.invoke('updates.getStatus') });
  },
  install: async () => {
    await window.offtab.invoke('updates.install');
    await get().refresh();
  },
}));
