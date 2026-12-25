import { create } from 'zustand';
import type { Notification } from '../../../shared/notification';

interface NotificationsState {
  /** Oldest first. */
  readonly notifications: readonly Notification[];
  /** The version of the list in `notifications`. `null` until the first answer. */
  readonly revision: number | null;
  readonly refresh: () => Promise<void>;
  /** Marks a notification read, then opens its link or page. */
  readonly open: (id: string) => Promise<void>;
  readonly markRead: (ids: readonly string[]) => Promise<void>;
  readonly remove: (ids: readonly string[]) => Promise<void>;
}

export const useNotificationsStore = create<NotificationsState>()((set, get) => ({
  notifications: [],
  revision: null,
  refresh: async () => {
    const request = { knownRevision: get().revision };
    const { revision, notifications } = await window.offtab.invoke('notifications.list', request);
    if (notifications) set({ revision, notifications });
  },
  open: async (id) => {
    await window.offtab.invoke('notifications.open', { id });
    await get().refresh();
  },
  markRead: async (ids) => {
    await window.offtab.invoke('notifications.markRead', { ids: [...ids] });
    await get().refresh();
  },
  remove: async (ids) => {
    await window.offtab.invoke('notifications.remove', { ids: [...ids] });
    await get().refresh();
  },
}));
