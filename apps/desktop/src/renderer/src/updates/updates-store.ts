import { create } from 'zustand';
import { releasePageOf } from '../../../shared/release-page';
import type { UpdateStatus } from '../../../shared/update-status';

interface UpdatesState {
  readonly status: UpdateStatus;
  readonly refresh: () => Promise<void>;
  readonly check: () => Promise<void>;
  /** Opens the newer version's page, for an Offtab that can't update itself. */
  readonly download: () => void;
  /** Stops every app, installs the update and opens Offtab again. */
  readonly install: () => Promise<void>;
}

export const useUpdatesStore = create<UpdatesState>()((set, get) => ({
  status: { state: 'off' },
  refresh: async () => {
    set({ status: await window.offtab.invoke('updates.getStatus') });
  },
  check: async () => {
    await window.offtab.invoke('updates.check');
    await get().refresh();
  },
  download: () => {
    const { status } = get();
    if (status.state === 'available') window.open(releasePageOf(status.version));
  },
  install: async () => {
    await window.offtab.invoke('updates.install');
    await get().refresh();
  },
}));
