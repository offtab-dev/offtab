import type { AppNotifications } from '@offtab/app-sdk';
import { targetOf, toAppNotification } from '../../../shared/app-notification';
import type { Notification } from '../../../shared/notification';
import { useNotificationsStore } from './notifications-store';
import { unreadIds } from './unread-ids';

/** The SDK's notification calls for one app, which only reach that app's notifications. */
export const createAppNotifications = (app: string): AppNotifications => {
  const ownOf = (notifications: readonly Notification[]): readonly Notification[] =>
    notifications.filter((each) => each.app === app);

  const fetchOwn = async (): Promise<readonly Notification[]> => {
    await useNotificationsStore.getState().refresh();
    return ownOf(useNotificationsStore.getState().notifications);
  };

  return {
    notify: async (options) => {
      const { title, body } = options;
      const request = { app, title, body, target: targetOf(options) };
      await window.offtab.invoke('notifications.send', request);
      await useNotificationsStore.getState().refresh();
    },
    listNotifications: async () => (await fetchOwn()).map(toAppNotification),
    ackNotifications: async (ids) => {
      const unread = unreadIds(await fetchOwn());
      const chosen = ids ? unread.filter((id) => ids.includes(id)) : unread;
      if (chosen.length > 0) await useNotificationsStore.getState().markRead(chosen);
    },
    onNotification: (listener) =>
      useNotificationsStore.subscribe(({ notifications }, previous) => {
        if (notifications === previous.notifications) return;
        const known = new Set(previous.notifications.map(({ id }) => id));
        for (const each of ownOf(notifications).filter(({ id }) => !known.has(id))) {
          try {
            listener(toAppNotification(each));
          } catch (error) {
            // An app's mistake mustn't stop Offtab's own screens updating.
            reportError(error);
          }
        }
      }),
  };
};
