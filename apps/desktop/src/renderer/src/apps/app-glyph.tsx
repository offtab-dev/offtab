import { LayoutGrid } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { APP_COLORS } from '../../../shared/app-colors';
import type { AppSummary } from '../../../shared/app-summary';

const LucideIcon = lazy(async () => ({ default: (await import('./lucide-icon')).LucideIcon }));

const SIZES = {
  small: { square: 'size-6 rounded-sm', icon: 16 },
  large: { square: 'size-9 rounded-md', icon: 18 },
} as const;

export interface AppGlyphProps extends Pick<AppSummary, 'icon' | 'color'> {
  readonly size?: keyof typeof SIZES;
}

/** An app's icon on a square of its colour. Grey without a colour, and plain without an icon. */
export const AppGlyph = ({ icon, color, size = 'small' }: AppGlyphProps) => {
  const { square, icon: iconSize } = SIZES[size];
  const look = color === null ? undefined : APP_COLORS[color];
  const fallback = <LayoutGrid size={iconSize} aria-hidden="true" />;
  return (
    <span
      data-app-color={color ?? 'none'}
      style={{ backgroundColor: look?.background, color: look?.icon }}
      className={`flex shrink-0 items-center justify-center bg-hover text-muted ${square}`}
    >
      {icon === null ? (
        fallback
      ) : (
        <Suspense fallback={fallback}>
          <LucideIcon name={icon} size={iconSize} />
        </Suspense>
      )}
    </span>
  );
};
