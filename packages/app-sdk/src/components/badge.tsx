import type { ReactNode } from 'react';

/** A pale shade of the text's colour. */
const TINT = 'bg-[color-mix(in_srgb,currentColor_12%,var(--offtab-color-panel))]';

const TONES = {
  neutral: 'bg-hover',
  accent: 'bg-accent-bg text-accent-text',
  ok: `${TINT} text-ok`,
  warn: `${TINT} text-warn`,
  danger: `${TINT} text-danger`,
} as const;

export interface BadgeProps {
  /** `neutral` if left out. */
  readonly tone?: keyof typeof TONES;
  readonly children: ReactNode;
}

/** A word or two about something's state, such as "Ready". */
export const Badge = ({ tone = 'neutral', children }: BadgeProps) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-sm px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}
  >
    {children}
  </span>
);
