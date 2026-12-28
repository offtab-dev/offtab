import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'bg-accent font-bold text-on-accent hover:brightness-110',
  secondary: 'bg-control font-semibold hover:bg-control-hover',
  danger: 'bg-control font-semibold text-danger hover:bg-control-hover',
} as const;

export interface ButtonProps extends ComponentProps<'button'> {
  /** `secondary` if left out. Use one `primary` button per page. */
  readonly variant?: keyof typeof VARIANTS;
}

/** Takes everything a `<button>` does. Doesn't submit a form unless its `type` is `submit`. */
export const Button = ({ variant = 'secondary', className = '', ...props }: ButtonProps) => (
  <button
    type="button"
    className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-md px-3.5 transition disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
    {...props}
  />
);
