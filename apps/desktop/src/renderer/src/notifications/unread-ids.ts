import type { Notification } from '../../../shared/notification';

/** The ids of unread notifications: one app's, or every app's when `app` is left out. */
export const unreadIds = (
  notifications: readonly Notification[],
  app?: string,
): readonly string[] =>
  notifications
    .filter((each) => !each.isRead && (app === undefined || each.app === app))
    .map(({ id }) => id);
