import { Ellipsis } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { AppSummary } from '../../../shared/app-summary';
import { useAppSwitchStore } from '../apps/app-switch-store';
import { useAppsStore } from '../apps/apps-store';
import { BackendMenuItems } from '../backends/backend-menu-items';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { useNotificationsStore } from '../notifications/notifications-store';
import { unreadIds } from '../notifications/unread-ids';

const ICON_SIZE = 14;

const setDevMode = async (name: string, isOn: boolean): Promise<void> => {
  await window.offtab.invoke('apps.setDevMode', { name, isOn });
  await useAppsStore.getState().refresh();
};

const MarkReadItem = ({ appName }: { readonly appName: string }) => {
  const { notifications, markRead } = useNotificationsStore();
  const unread = unreadIds(notifications, appName);
  return (
    <DropdownMenuItem disabled={unread.length === 0} onSelect={() => void markRead(unread)}>
      Mark notifications as read
    </DropdownMenuItem>
  );
};

interface AppRowMenuProps {
  readonly app: AppSummary;
  readonly isCollapsed: boolean;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
}

export const AppRowMenu = ({ app, isCollapsed, isOpen, onOpenChange }: AppRowMenuProps) => {
  const navigate = useNavigate();
  const switchApp = useAppSwitchStore((state) => state.switchApp);

  return (
    <DropdownMenu open={isOpen} onOpenChange={onOpenChange} modal={false}>
      {/* The collapsed sidebar has no room for the button, but the menu still opens beside it. */}
      <DropdownMenuTrigger
        aria-label={`${app.displayName} menu`}
        className={`absolute inset-y-0 right-1 my-auto flex size-6 items-center justify-center rounded-sm bg-hover text-muted opacity-0 hover:text-text data-[state=open]:opacity-100 ${
          isCollapsed ? 'invisible' : 'group-hover:opacity-100 focus-visible:opacity-100'
        }`}
      >
        <Ellipsis size={ICON_SIZE} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => void navigate('/apps')}>
          Open in Manage apps
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => void window.offtab.invoke('apps.showInFolder', { folder: app.folder })}
        >
          Show in folder
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate(`/logs/${app.name ?? ''}`)}>
          Logs
        </DropdownMenuItem>
        <BackendMenuItems app={app} />
        <MarkReadItem appName={app.name ?? ''} />
        <DropdownMenuCheckboxItem
          checked={app.isDevMode}
          onCheckedChange={(isOn) => void setDevMode(app.name ?? '', isOn)}
        >
          Dev mode
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem onSelect={() => void switchApp(app, false)}>Disable</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
