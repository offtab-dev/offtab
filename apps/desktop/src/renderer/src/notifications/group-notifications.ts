import type { AppSummary } from '../../../shared/app-summary';
import type { Notification } from '../../../shared/notification';

export interface NotificationGroup {
  readonly app: string;
  readonly displayName: string;
  readonly icon: string | null;
  /** Newest first. */
  readonly notifications: readonly Notification[];
}

/** Groups notifications by app. The app with the newest one comes first. */
export const groupNotifications = (
  notifications: readonly Notification[],
  apps: readonly Pick<AppSummary, 'name' | 'displayName' | 'icon'>[],
): readonly NotificationGroup[] => {
  const byApp = new Map<string, Notification[]>();
  for (const notification of [...notifications].reverse()) {
    const inGroup = byApp.get(notification.app);
    if (inGroup) inGroup.push(notification);
    else byApp.set(notification.app, [notification]);
  }
  return [...byApp].map(([name, inGroup]) => {
    const app = apps.find((each) => each.name === name);
    return {
      app: name,
      displayName: app?.displayName ?? name,
      icon: app?.icon ?? null,
      notifications: inGroup,
    };
  });
};
