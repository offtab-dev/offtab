import type { ComponentProps, ReactNode } from 'react';
import { NavLink } from 'react-router';

interface NavItemProps {
  readonly to: string;
  readonly label: string;
  /** Left out for a page inside an app, which is indented instead. */
  readonly icon?: ReactNode;
  readonly isCollapsed: boolean;
  readonly badge?: ReactNode;
  /** Also highlights it on another page, such as one opened from its own. */
  readonly isHighlighted?: boolean;
}

type NavItemContentProps = Omit<NavItemProps, 'to' | 'isHighlighted'>;

const navItemClass = (isActive: boolean, isCollapsed: boolean): string =>
  `relative flex h-row shrink-0 items-center gap-2.5 rounded-md transition-colors hover:bg-hover hover:text-text ${
    isCollapsed ? 'justify-center' : 'px-2.5'
  } ${isActive ? 'bg-hover font-medium text-text' : 'text-muted'}`;

const NavItemContent = ({ label, icon, isCollapsed, badge }: NavItemContentProps) => (
  <>
    {icon === undefined ? (
      <span className="w-4 shrink-0" />
    ) : (
      <span className="shrink-0">{icon}</span>
    )}
    <span className={isCollapsed ? 'sr-only' : 'grow truncate text-left'}>{label}</span>
    {badge}
  </>
);

export const NavItem = ({ to, isHighlighted = false, ...content }: NavItemProps) => (
  <NavLink
    to={to}
    end
    title={content.isCollapsed ? content.label : undefined}
    className={({ isActive }) => navItemClass(isActive || isHighlighted, content.isCollapsed)}
  >
    <NavItemContent {...content} />
  </NavLink>
);

type NavButtonProps = NavItemContentProps & {
  readonly isActive: boolean;
} & ComponentProps<'button'>;

/** Looks like a `NavItem`, but opens something instead of going to a page. */
export const NavButton = ({
  label,
  icon,
  isCollapsed,
  badge,
  isActive,
  ...props
}: NavButtonProps) => (
  <button
    type="button"
    title={isCollapsed ? label : undefined}
    className={navItemClass(isActive, isCollapsed)}
    {...props}
  >
    <NavItemContent label={label} icon={icon} isCollapsed={isCollapsed} badge={badge} />
  </button>
);
