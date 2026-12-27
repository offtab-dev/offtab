import type { Notification } from '../../../shared/notification';

/** The ids of unread notifications: one app's, or every app's when `app` is left out. */
export const unreadIds = (
  notifications: readonly Notification[],
  app?: string,
): readonly string[] => {
  const unread = notifications.filter(({ isRead }) => !isRead);
  const chosen = app === undefined ? unread : unread.filter((each) => each.app === app);
  return chosen.map(({ id }) => id);
};
