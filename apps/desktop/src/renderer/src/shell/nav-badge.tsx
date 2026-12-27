const MAX_COUNT = 99;

interface NavBadgeProps {
  readonly badge: number | string;
  readonly isCollapsed: boolean;
}

const textOf = (badge: number | string): string => {
  if (typeof badge === 'string') return badge;
  return badge > MAX_COUNT ? `${String(MAX_COUNT)}+` : String(badge);
};

/** A count or a word beside an app. The collapsed sidebar only has room for a dot. */
export const NavBadge = ({ badge, isCollapsed }: NavBadgeProps) => {
  const text = textOf(badge);
  if (isCollapsed) {
    return (
      <span className="absolute top-1 right-1 size-2 rounded-full bg-accent">
        <span className="sr-only">{text}</span>
      </span>
    );
  }
  return (
    <span className="ml-auto inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-on-accent">
      {text}
    </span>
  );
};
