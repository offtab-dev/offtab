import type { ReactNode } from 'react';

const TONES = {
  neutral: 'border-transparent bg-hover',
  accent: 'border-transparent bg-accent-bg text-accent-text',
  ok: 'border-line text-ok',
  warn: 'border-line text-warn',
  danger: 'border-line text-danger',
} as const;

export interface BadgeProps {
  /** `neutral` if left out. */
  readonly tone?: keyof typeof TONES;
  readonly children: ReactNode;
}

/** A word or two about something's state, such as "Ready". */
export const Badge = ({ tone = 'neutral', children }: BadgeProps) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${TONES[tone]}`}
  >
    {children}
  </span>
);
