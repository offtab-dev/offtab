import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

interface NavItemProps {
  readonly to: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly isCollapsed: boolean;
}

export const NavItem = ({ to, label, icon, isCollapsed }: NavItemProps) => (
  <NavLink
    to={to}
    end
    title={isCollapsed ? label : undefined}
    className={({ isActive }) =>
      `flex h-row shrink-0 items-center gap-2.5 rounded-md transition-colors hover:bg-hover hover:text-text ${
        isCollapsed ? 'justify-center' : 'px-2.5'
      } ${isActive ? 'bg-hover font-medium text-text' : 'text-muted'}`
    }
  >
    <span className="shrink-0">{icon}</span>
    <span className={isCollapsed ? 'sr-only' : 'truncate'}>{label}</span>
  </NavLink>
);
