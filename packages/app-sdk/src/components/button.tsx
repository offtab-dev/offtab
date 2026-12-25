import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'bg-accent font-semibold text-on-accent',
  secondary: 'border border-line bg-panel font-medium hover:bg-hover',
  danger: 'border border-line bg-panel font-medium text-danger hover:bg-hover',
} as const;

export interface ButtonProps extends ComponentProps<'button'> {
  /** `secondary` if left out. Use one `primary` button per page. */
  readonly variant?: keyof typeof VARIANTS;
}

/** Takes everything a `<button>` does. Doesn't submit a form unless its `type` is `submit`. */
export const Button = ({ variant = 'secondary', className = '', ...props }: ButtonProps) => (
  <button
    type="button"
    className={`inline-flex h-7.5 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
    {...props}
  />
);
