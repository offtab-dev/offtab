const MAX_COUNT = 99;

interface NavBadgeProps {
  readonly badge: number | string;
  readonly isCollapsed: boolean;
}

const textOf = (badge: number | string): string => {
  if (typeof badge === 'string') return badge;
  return badge > MAX_COUNT ? `${String(MAX_COUNT)}+` : String(badge);
};

const Word = ({ text, isCollapsed }: { readonly text: string; readonly isCollapsed: boolean }) => (
  <span className={isCollapsed ? 'sr-only' : 'shrink-0 text-xs font-medium text-muted'}>
    {text}
  </span>
);

/** A count or a word beside an app. When collapsed, a count is a dot, and a word isn't shown. */
export const NavBadge = ({ badge, isCollapsed }: NavBadgeProps) => {
  const text = textOf(badge);
  if (typeof badge === 'string') return <Word text={text} isCollapsed={isCollapsed} />;
  if (isCollapsed) {
    return (
      <span className="absolute top-1 right-1 size-2 rounded-full bg-accent">
        <span className="sr-only">{text}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex h-5.5 min-w-5.5 shrink-0 items-center justify-center rounded-sm bg-accent px-1.5 text-xs font-bold text-on-accent">
      {text}
    </span>
  );
};
