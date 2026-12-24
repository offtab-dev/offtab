const MAX_COUNT = 99;

interface NavBadgeProps {
  readonly count: number;
  readonly isCollapsed: boolean;
}

/** An app's count. The collapsed sidebar only has room for a dot. */
export const NavBadge = ({ count, isCollapsed }: NavBadgeProps) => {
  const text = count > MAX_COUNT ? `${String(MAX_COUNT)}+` : String(count);
  if (isCollapsed) {
    return (
      <span className="absolute top-1 right-1 size-2 rounded-full bg-accent">
        <span className="sr-only">{text}</span>
      </span>
    );
  }
  return (
    <span className="ml-auto inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-on-accent group-hover:invisible">
      {text}
    </span>
  );
};
