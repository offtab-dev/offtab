import type { AppNotification, AppNotifications } from '@offtab/app-sdk';
import { OfftabError } from '../../../shared/errors';
import type { Notification, NotificationTarget } from '../../../shared/notification';
import { useNotificationsStore } from './notifications-store';
import { unreadIds } from './unread-ids';

interface Opens {
  readonly link?: string;
  readonly route?: string;
}

const targetOf = ({ link, route }: Opens): NotificationTarget | null => {
  // The SDK's types rule this out, but an app may be plain JavaScript.
  if (link !== undefined && route !== undefined) {
    throw new OfftabError('INVALID_TARGET', 'Give a notification a link or a route, not both.');
  }
  if (link !== undefined) return { kind: 'link', url: link };
  if (route !== undefined) return { kind: 'route', route };
  return null;
};

const toAppNotification = (notification: Notification): AppNotification => {
  const { id, title, body, target, createdAt, isRead } = notification;
  return {
    id,
    title,
    body,
    ...(target?.kind === 'link' && { link: target.url }),
    ...(target?.kind === 'route' && { route: target.route }),
    createdAt,
    isRead,
  };
};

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
