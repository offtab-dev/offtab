import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { z } from 'zod';
import { notificationSchema } from '../shared/notification';
import type { NewNotification, Notification } from '../shared/notification';
import type { NotificationLimits } from '../shared/notification-limits';
import { DATA_DIR } from './data-folder';
import { readJsonFile, writeJsonFileSync } from './json-file';

const NOTIFICATIONS_FILE = join(DATA_DIR, 'notifications.json');
const MS_PER_DAY = 86_400_000;

export interface NotificationStore {
  /** Oldest first. */
  readonly getAll: () => readonly Notification[];
  readonly add: (notification: NewNotification) => Notification;
  readonly markRead: (ids: readonly string[]) => void;
  readonly remove: (ids: readonly string[]) => void;
  /** Removes what's over the limits. Call it after they change. */
  readonly prune: () => void;
  /** Goes up with each change, so the UI can tell when to fetch the list again. */
  readonly getRevision: () => number;
  /** Calls `listener` after each change. */
  readonly onChange: (listener: () => void) => void;
}

/** Drops notifications that are too old, then the oldest ones over the limit. */
export const pruneNotifications = (
  notifications: readonly Notification[],
  now: number,
  { days, count }: NotificationLimits,
): readonly Notification[] => {
  const oldest = now - days * MS_PER_DAY;
  return notifications.filter(({ createdAt }) => createdAt >= oldest).slice(-count);
};

/** Every app's notifications, saved in `~/.offtab/notifications.json`. */
export const loadNotifications = async (
  getLimits: () => NotificationLimits,
  file: string = NOTIFICATIONS_FILE,
): Promise<NotificationStore> => {
  const saved = await readJsonFile(file, z.array(notificationSchema), []);
  let notifications = pruneNotifications(saved, Date.now(), getLimits());
  let revision = 0;
  const listeners: (() => void)[] = [];

  const save = (updated: readonly Notification[]): void => {
    writeJsonFileSync(file, updated);
    notifications = updated;
    revision += 1;
    for (const listener of listeners) listener();
  };

  return {
    getAll: () => notifications,
    add: (notification) => {
      const createdAt = Date.now();
      const added = { ...notification, id: randomUUID(), createdAt, isRead: false };
      save(pruneNotifications([...notifications, added], createdAt, getLimits()));
      return added;
    },
    markRead: (ids) => {
      const read = new Set(ids);
      save(notifications.map((each) => (read.has(each.id) ? { ...each, isRead: true } : each)));
    },
    remove: (ids) => {
      const removed = new Set(ids);
      save(notifications.filter(({ id }) => !removed.has(id)));
    },
    prune: () => {
      const kept = pruneNotifications(notifications, Date.now(), getLimits());
      if (kept.length < notifications.length) save(kept);
    },
    getRevision: () => revision,
    onChange: (listener) => {
      listeners.push(listener);
    },
  };
};
