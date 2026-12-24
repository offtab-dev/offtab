import { Bell, LayoutGrid, Settings } from 'lucide-react';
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

  return (
    <nav
      aria-label="Main"
      className={`flex shrink-0 flex-col gap-1 overflow-hidden select-none border-r border-line bg-sidebar px-2 pb-3 transition-[width] ${
        isCollapsed ? 'w-15' : 'w-58'
      }`}
    >
      <SidebarHeader isMac={isMac} isCollapsed={isCollapsed} />
      <SearchButton platform={platform} isCollapsed={isCollapsed} />

      <SidebarApps isCollapsed={isCollapsed} />
      <NavItem
        to="/apps"
        label="Manage apps"
        icon={<LayoutGrid size={ICON_SIZE} aria-hidden="true" />}
        isCollapsed={isCollapsed}
      />

      <div className="mt-auto flex flex-col gap-1">
        <NavItem
          to="/notifications"
          label="Notifications"
          icon={<Bell size={ICON_SIZE} aria-hidden="true" />}
          isCollapsed={isCollapsed}
        />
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
