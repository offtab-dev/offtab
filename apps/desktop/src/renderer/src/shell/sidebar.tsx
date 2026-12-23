import type { LucideIcon } from 'lucide-react';
import { Bell, CalendarClock, LayoutGrid, PanelLeft, Search, Settings } from 'lucide-react';
import { NavLink } from 'react-router';
import { paletteShortcutLabel } from '../palette/use-palette-shortcut';
import { IconButton } from './icon-button';
import { Logo } from './logo';

interface NavItemProps {
  readonly to: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly isCollapsed: boolean;
}

const NavItem = ({ to, label, icon: Icon, isCollapsed }: NavItemProps) => {
  return (
    <NavLink
      to={to}
      title={isCollapsed ? label : undefined}
      className={({ isActive }) =>
        `flex h-row items-center gap-2.5 rounded-md transition-colors hover:bg-hover hover:text-text ${
          isCollapsed ? 'justify-center' : 'px-2.5'
        } ${isActive ? 'bg-hover font-medium text-text' : 'text-muted'}`
      }
    >
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      <span className={isCollapsed ? 'sr-only' : ''}>{label}</span>
    </NavLink>
  );
};

interface SidebarProps {
  readonly platform: string;
  readonly isCollapsed: boolean;
  readonly onCollapse: () => void;
  readonly onOpenPalette: () => void;
}

export const Sidebar = ({ platform, isCollapsed, onCollapse, onOpenPalette }: SidebarProps) => {
  const isMac = platform === 'darwin';

  return (
    <nav
      aria-label="Main"
      className={`flex shrink-0 flex-col gap-1 overflow-hidden select-none border-r border-line bg-sidebar px-2 pb-3 transition-[width] ${
        isCollapsed ? 'w-15' : 'w-58'
      }`}
    >
      {/* Drags the window. On macOS, the traffic lights sit at its left end. */}
      <div
        className={`drag-region mb-2 flex h-10 shrink-0 items-center ${
          isCollapsed ? 'justify-center' : `justify-between pr-0.5 ${isMac ? 'pl-17' : 'pl-2.5'}`
        }`}
      >
        {!(isMac && isCollapsed) && (
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <Logo />
            {!isCollapsed && <span>Offtab</span>}
          </div>
        )}
        {!isCollapsed && (
          <IconButton label="Collapse sidebar" onClick={onCollapse}>
            <PanelLeft size={16} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenPalette}
        title={isCollapsed ? 'Search' : undefined}
        className={`mb-2 flex h-row shrink-0 items-center gap-2.5 rounded-md border border-line bg-panel text-muted transition-colors hover:bg-hover hover:text-text ${
          isCollapsed ? 'justify-center' : 'px-2.5'
        }`}
      >
        <Search size={15} aria-hidden="true" className="shrink-0" />
        <span className={isCollapsed ? 'sr-only' : 'flex-1 text-left'}>Search</span>
        {!isCollapsed && (
          <kbd className="font-mono text-[11px]">{paletteShortcutLabel(platform)}</kbd>
        )}
      </button>

      {!isCollapsed && (
        <>
          <div className="px-2.5 pt-1 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase">
            Apps
          </div>
          <p className="px-2.5 pb-2 text-muted">No apps yet.</p>
        </>
      )}
      <NavItem to="/apps" label="Manage apps" icon={LayoutGrid} isCollapsed={isCollapsed} />

      <div className="my-2 border-t border-line" />
      <NavItem to="/schedules" label="Schedules" icon={CalendarClock} isCollapsed={isCollapsed} />

      <div className="mt-auto flex flex-col gap-1">
        <NavItem to="/notifications" label="Notifications" icon={Bell} isCollapsed={isCollapsed} />
        <NavItem to="/settings" label="Settings" icon={Settings} isCollapsed={isCollapsed} />
      </div>
    </nav>
  );
};
