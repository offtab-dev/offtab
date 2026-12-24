import { LayoutGrid } from 'lucide-react';
import { lazy, Suspense } from 'react';

const LucideIcon = lazy(async () => ({ default: (await import('./lucide-icon')).LucideIcon }));

interface AppGlyphProps {
  /** A Lucide icon name. */
  readonly name: string | null;
  readonly size: number;
}

/** An app's icon, or a plain one if it has none. */
export const AppGlyph = ({ name, size }: AppGlyphProps) => {
  const fallback = <LayoutGrid size={size} aria-hidden="true" />;
  if (name === null) return fallback;
  return (
    <Suspense fallback={fallback}>
      <LucideIcon name={name} size={size} />
    </Suspense>
  );
};
