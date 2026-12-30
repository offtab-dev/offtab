import { LayoutGrid, Settings } from 'lucide-react';
import { useMatch } from 'react-router';
import { NotificationsButton } from '../notifications/notifications-button';
import { UpdateButton } from '../updates/update-button';
import { NavItem } from './nav-item';
import { SearchButton } from './search-button';
import { SidebarApps } from './sidebar-apps';
import { SidebarHeader } from './sidebar-header';
import { useSidebarStore } from './sidebar-store';

const ICON_SIZE = 16;

interface SidebarProps {
  readonly platform: string;
}

export const Sidebar = ({ platform }: SidebarProps) => {
  const isMac = platform === 'darwin';
  const isCollapsed = useSidebarStore((state) => state.isCollapsed);
  const isManagingApp = useMatch('/manage/:folder') !== null;

  return (
    <nav
      aria-label="Main"
      className={`flex shrink-0 flex-col overflow-hidden select-none bg-sidebar px-3 pb-3.5 transition-[width] ${
        isCollapsed ? 'w-16' : 'w-58'
      }`}
    >
      <SidebarHeader isMac={isMac} isCollapsed={isCollapsed} />
      <SearchButton platform={platform} isCollapsed={isCollapsed} />

      <SidebarApps isCollapsed={isCollapsed} />

      <div className="mt-auto flex shrink-0 flex-col gap-0.5 pt-2">
        <UpdateButton isCollapsed={isCollapsed} />
        <NavItem
          to="/apps"
          label="Manage apps"
          isHighlighted={isManagingApp}
          icon={<LayoutGrid size={ICON_SIZE} aria-hidden="true" />}
          isCollapsed={isCollapsed}
        />
        <NotificationsButton isCollapsed={isCollapsed} />
        <NavItem
          to="/settings"
          label="Settings"
          icon={<Settings size={ICON_SIZE} aria-hidden="true" />}
          isCollapsed={isCollapsed}
        />
      </div>
    </nav>
  );
};
