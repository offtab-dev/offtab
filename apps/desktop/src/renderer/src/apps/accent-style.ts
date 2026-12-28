import type { CSSProperties } from 'react';
import { APP_COLORS } from '../../../shared/app-colors';
import type { AppSummary } from '../../../shared/app-summary';

const TINT_STRENGTH = '12%';

/** Changes Offtab's accent to the app's colour, for what's inside. Without one, it stays orange. */
export const accentStyleOf = (color: AppSummary['chosenColor']): CSSProperties => {
  if (color === null) return {};
  const { background, icon, textStrength } = APP_COLORS[color];
  return {
    '--offtab-color-accent': background,
    '--offtab-color-on-accent': icon,
    '--offtab-color-knob': icon,
    '--offtab-color-accent-text': `color-mix(in srgb, ${background} ${textStrength}, var(--offtab-color-text))`,
    '--offtab-color-accent-bg': `color-mix(in srgb, ${background} ${TINT_STRENGTH}, var(--offtab-color-panel))`,
  } as CSSProperties;
};
