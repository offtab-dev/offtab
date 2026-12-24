import { LayoutGrid } from 'lucide-react';
import { lazy, Suspense } from 'react';

const LucideIcon = lazy(async () => ({ default: (await import('./lucide-icon')).LucideIcon }));

const ICON_SIZE = 18;

/** An app's icon on its tile, or a plain one if it has none. */
export const AppIcon = ({ name }: { readonly name: string | null }) => {
  const fallback = <LayoutGrid size={ICON_SIZE} aria-hidden="true" />;
  return (
    <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-accent-bg text-accent-text">
      {name === null ? (
        fallback
      ) : (
        <Suspense fallback={fallback}>
          <LucideIcon name={name} size={ICON_SIZE} />
        </Suspense>
      )}
    </div>
  );
};
