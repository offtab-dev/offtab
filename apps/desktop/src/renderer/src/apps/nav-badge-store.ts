import { create } from 'zustand';

interface NavBadgeState {
  /** Counts by app name. Apps without a badge aren't in it. */
  readonly badges: ReadonlyMap<string, number>;
  readonly refresh: () => Promise<void>;
  /** Sets an app's badge. 0, or anything that isn't a count, removes it. */
  readonly setBadge: (name: string, count: number) => Promise<void>;
}

export const useNavBadgeStore = create<NavBadgeState>()((set, get) => ({
  badges: new Map(),
  refresh: async () => {
    const { badges } = await window.offtab.invoke('badges.list');
    set({ badges: new Map(Object.entries(badges)) });
  },
  setBadge: async (name, count) => {
    const request = { name, count: Number.isFinite(count) ? count : 0 };
    await window.offtab.invoke('badges.set', request);
    await get().refresh();
  },
}));
