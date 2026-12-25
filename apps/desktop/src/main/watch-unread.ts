import type { NotificationStore } from './notification-store';

/** Tells `listener` whether anything is unread: now, then each time the answer changes. */
export const watchUnread = (
  { getAll, onChange }: Pick<NotificationStore, 'getAll' | 'onChange'>,
  listener: (hasUnread: boolean) => void,
): void => {
  const checkUnread = (): boolean => getAll().some(({ isRead }) => !isRead);
  let hasUnread = checkUnread();
  listener(hasUnread);
  onChange(() => {
    if (checkUnread() === hasUnread) return;
    hasUnread = !hasUnread;
    listener(hasUnread);
  });
};
