import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Bell } from 'lucide-react';
import { NavBadge } from '../shell/nav-badge';
import { NavButton } from '../shell/nav-item';
import { useNotificationsPanelStore } from './notifications-panel-store';
import { NotificationsPanel } from './notifications-panel';
import { useNotificationsStore } from './notifications-store';
import { unreadIds } from './unread-ids';

const ICON_SIZE = 16;

/** The bell. Its panel floats beside the sidebar, below the title bar. */
export const NotificationsButton = ({ isCollapsed }: { readonly isCollapsed: boolean }) => {
  const { isOpen, setOpen } = useNotificationsPanelStore();
  const unreadCount = useNotificationsStore((state) => unreadIds(state.notifications).length);

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={setOpen} modal={false}>
      <DialogPrimitive.Trigger asChild>
        <NavButton
          label="Notifications"
          icon={<Bell size={ICON_SIZE} aria-hidden="true" />}
          isCollapsed={isCollapsed}
          isActive={isOpen}
          badge={unreadCount > 0 && <NavBadge badge={unreadCount} isCollapsed={isCollapsed} />}
        />
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={`fixed bottom-3 flex max-h-[calc(100%-60px)] w-95 flex-col rounded-lg bg-panel outline-12 outline-bg transition starting:-translate-x-4 starting:opacity-0 ${
            isCollapsed ? 'left-19' : 'left-61'
          }`}
        >
          <NotificationsPanel />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
