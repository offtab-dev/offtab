import { Button, Toggle } from '@offtab/app-sdk';
import { AppGlyph } from '../apps/app-glyph';
import { useAppsStore } from '../apps/apps-store';
import { DialogTitle } from '../components/ui/dialog';
import { useDoNotDisturbStore } from './do-not-disturb-store';
import { groupNotifications } from './group-notifications';
import type { NotificationGroup } from './group-notifications';
import { NotificationRow } from './notification-row';
import { useNotificationsPanelStore } from './notifications-panel-store';
import { useNotificationsStore } from './notifications-store';

const ICON_SIZE = 14;

const PanelHeader = () => {
  const { notifications, markRead, remove } = useNotificationsStore();
  const { isOn, setOn } = useDoNotDisturbStore();
  const unread = notifications.filter(({ isRead }) => !isRead);

  return (
    <header className="flex flex-col gap-3 border-b border-line p-3.5">
      <div className="flex items-center gap-2">
        <DialogTitle className="m-0 mr-auto text-sm font-semibold">Notifications</DialogTitle>
        <Button
          disabled={unread.length === 0}
          onClick={() => void markRead(unread.map(({ id }) => id))}
        >
          Mark all read
        </Button>
        <Button
          disabled={notifications.length === 0}
          onClick={() => void remove(notifications.map(({ id }) => id))}
        >
          Clear
        </Button>
      </div>
      <div className="flex items-center justify-between">
        <span>Do not disturb</span>
        <Toggle label="Do not disturb" isOn={isOn} onChange={setOn} />
      </div>
    </header>
  );
};

const GroupSection = ({ group }: { readonly group: NotificationGroup }) => {
  const open = useNotificationsStore((state) => state.open);
  const markRead = useNotificationsStore((state) => state.markRead);
  const setPanelOpen = useNotificationsPanelStore((state) => state.setOpen);

  return (
    <section aria-label={group.displayName}>
      <h3 className="m-0 flex items-center gap-2 px-2 py-1 text-xs font-medium text-muted">
        <AppGlyph name={group.icon} size={ICON_SIZE} />
        <span className="truncate">{group.displayName}</span>
      </h3>
      <ul className="m-0 list-none p-0">
        {group.notifications.map((notification) => (
          <NotificationRow
            key={notification.id}
            notification={notification}
            onOpen={() => {
              setPanelOpen(false);
              void open(notification.id);
            }}
            onMarkRead={() => void markRead([notification.id])}
          />
        ))}
      </ul>
    </section>
  );
};

/** Every app's notifications, and the do not disturb switch. */
export const NotificationsPanel = () => {
  const notifications = useNotificationsStore((state) => state.notifications);
  const apps = useAppsStore((state) => state.apps) ?? [];
  const groups = groupNotifications(notifications, apps);

  return (
    <>
      <PanelHeader />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-2">
        {groups.length === 0 && (
          <p className="m-0 py-8 text-center text-muted">Nothing here yet.</p>
        )}
        {groups.map((group) => (
          <GroupSection key={group.app} group={group} />
        ))}
      </div>
    </>
  );
};
