import type { LucideIcon } from 'lucide-react';
import { Bell, CalendarClock, LayoutGrid, Settings } from 'lucide-react';
import { NavLink } from 'react-router';
import { Logo } from './logo';

interface NavItemProps {
  readonly to: string;
  readonly label: string;
  readonly icon: LucideIcon;
}

const NavItem = ({ to, label, icon: Icon }: NavItemProps) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex h-row items-center gap-2.5 rounded-md px-2.5 transition-colors hover:bg-hover hover:text-text ${
          isActive ? 'bg-hover font-medium text-text' : 'text-muted'
        }`
      }
    >
      <Icon size={16} aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  );
};

export const Sidebar = () => {
  return (
    <nav
      aria-label="Main"
      className="flex w-58 shrink-0 flex-col gap-1 border-r border-line bg-sidebar px-2 py-3"
    >
      <div className="mb-3 flex items-center gap-2 px-2.5 text-[15px] font-semibold">
        <Logo />
        <span>Offtab</span>
      </div>

      <div className="px-2.5 pt-1 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase">
        Apps
      </div>
      <p className="px-2.5 pb-2 text-muted">No apps yet.</p>
      <NavItem to="/apps" label="Manage apps" icon={LayoutGrid} />

      <div className="my-2 border-t border-line" />
      <NavItem to="/schedules" label="Schedules" icon={CalendarClock} />

      <div className="mt-auto flex flex-col gap-1">
        <NavItem to="/notifications" label="Notifications" icon={Bell} />
        <NavItem to="/settings" label="Settings" icon={Settings} />
      </div>
    </nav>
  );
};
