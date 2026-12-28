import { create } from 'zustand';
import type { BackendStatus } from '../../../shared/backend-status';

interface BackendsState {
  /** By app name. Only has apps that are on and have a backend. */
  readonly statuses: Readonly<Partial<Record<string, BackendStatus>>>;
  readonly refresh: () => Promise<void>;
}

export const useBackendsStore = create<BackendsState>()((set) => ({
  statuses: {},
  refresh: async () => {
    const { statuses } = await window.offtab.invoke('backends.getStatuses');
    set({ statuses });
  },
}));
