import { create } from 'zustand';

interface NavBadgeState {
  /** By app name. Apps without a badge aren't in it. */
  readonly badges: ReadonlyMap<string, number | string>;
  readonly refresh: () => Promise<void>;
  /** Sets an app's badge. 0, empty text or anything else that can't be shown removes it. */
  readonly setBadge: (name: string, badge: number | string) => Promise<void>;
}

export const useNavBadgeStore = create<NavBadgeState>()((set, get) => ({
  badges: new Map(),
  refresh: async () => {
    const { badges } = await window.offtab.invoke('badges.list');
    set({ badges: new Map(Object.entries(badges)) });
  },
  setBadge: async (name, badge) => {
    const canShow = typeof badge === 'string' || Number.isFinite(badge);
    await window.offtab.invoke('badges.set', { name, badge: canShow ? badge : 0 });
    await get().refresh();
  },
}));
