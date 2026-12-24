import { create } from 'zustand';

interface NavBadgeState {
  /** Counts by app name. Apps without a badge aren't in it. */
  readonly badges: ReadonlyMap<string, number>;
  /** Sets an app's badge. 0, or anything that isn't a count, removes it. */
  readonly setBadge: (appName: string, count: number) => void;
}

export const useNavBadgeStore = create<NavBadgeState>()((set, get) => ({
  badges: new Map(),
  setBadge: (appName, count) => {
    const whole = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
    if (whole === (get().badges.get(appName) ?? 0)) return;

    const badges = new Map(get().badges);
    if (whole === 0) badges.delete(appName);
    else badges.set(appName, whole);
    set({ badges });
  },
}));
