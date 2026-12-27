import type { AppStateStore } from './app-state';
import type { IpcDispatcher } from './ipc-dispatcher';
import type { NotificationStore } from './notification-store';
import type { Notifier } from './notifier';

export const handleNotifications = (
  dispatcher: IpcDispatcher,
  notifications: NotificationStore,
  notifier: Notifier,
  store: AppStateStore,
): void => {
  dispatcher.handle('notifications.send', (notification) => {
    notifier.send(notification);
  });
  dispatcher.handle('notifications.list', ({ knownRevision }) => {
    const revision = notifications.getRevision();
    const hasChanged = revision !== knownRevision;
    return { revision, notifications: hasChanged ? [...notifications.getAll()] : null };
  });
  dispatcher.handle('notifications.open', ({ id }) => {
    notifier.open(id);
  });
  dispatcher.handle('notifications.markRead', ({ ids }) => {
    notifications.markRead(ids);
  });
  dispatcher.handle('notifications.remove', ({ ids }) => {
    notifications.remove(ids);
  });
  dispatcher.handle('notifications.getLimits', () => store.get().notificationLimits);
  dispatcher.handle('notifications.setLimits', (notificationLimits) => {
    store.update({ notificationLimits });
    notifications.prune();
  });
};
