import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

interface NavItemProps {
  readonly to: string;
  readonly label: string;
  /** Left out for a page inside an app, which is indented instead. */
  readonly icon?: ReactNode;
  readonly isCollapsed: boolean;
  readonly badge?: ReactNode;
}

export const NavItem = ({ to, label, icon, isCollapsed, badge }: NavItemProps) => (
  <NavLink
    to={to}
    end
    title={isCollapsed ? label : undefined}
    className={({ isActive }) =>
      `relative flex h-row shrink-0 items-center gap-2.5 rounded-md transition-colors hover:bg-hover hover:text-text ${
        isCollapsed ? 'justify-center' : 'px-2.5'
      } ${isActive ? 'bg-hover font-medium text-text' : 'text-muted'}`
    }
  >
    {icon === undefined ? (
      <span className="w-4 shrink-0" />
    ) : (
      <span className="shrink-0">{icon}</span>
    )}
    <span className={isCollapsed ? 'sr-only' : 'truncate'}>{label}</span>
    {badge}
  </NavLink>
);
