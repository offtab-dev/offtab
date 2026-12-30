import type { ComponentProps, ReactNode } from 'react';
import { NavLink } from 'react-router';

interface NavItemProps {
  readonly to: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly isCollapsed: boolean;
  readonly badge?: ReactNode;
  /** Also highlights it on another page, such as one opened from its own. */
  readonly isHighlighted?: boolean;
}

type NavItemContentProps = Omit<NavItemProps, 'to' | 'isHighlighted'> & {
  /** Stands out, for something the user should do. */
  readonly isAccented?: boolean;
};

const navItemClass = (isActive: boolean, isCollapsed: boolean): string =>
  `relative flex h-row shrink-0 items-center gap-2.5 rounded-md font-semibold transition-colors hover:bg-hover ${
    isCollapsed ? 'justify-center' : 'px-2'
  } ${isActive ? 'bg-hover' : ''}`;

const NavItemContent = ({
  label,
  icon,
  isCollapsed,
  badge,
  isAccented = false,
}: NavItemContentProps) => (
  <>
    <span className={`flex w-6 shrink-0 justify-center ${isAccented ? '' : 'text-muted'}`}>
      {icon}
    </span>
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
  readonly isActive?: boolean;
} & ComponentProps<'button'>;

/** Looks like a `NavItem`, but opens something instead of going to a page. */
export const NavButton = ({
  label,
  icon,
  isCollapsed,
  badge,
  isActive = false,
  isAccented = false,
  ...props
}: NavButtonProps) => (
  <button
    type="button"
    title={isCollapsed ? label : undefined}
    className={`${navItemClass(isActive, isCollapsed)} disabled:pointer-events-none disabled:text-muted ${
      isAccented ? 'text-accent-text' : ''
    }`}
    {...props}
  >
    <NavItemContent
      label={label}
      icon={icon}
      isCollapsed={isCollapsed}
      badge={badge}
      isAccented={isAccented}
    />
  </button>
);
