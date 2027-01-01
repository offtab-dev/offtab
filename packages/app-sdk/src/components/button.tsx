import type { ComponentProps } from 'react';
import { buttonStyle } from './button-style.ts';
import type { ButtonVariant } from './button-style.ts';

export interface ButtonProps extends ComponentProps<'button'> {
  /** `secondary` if left out. Use one `primary` button per page. */
  readonly variant?: ButtonVariant;
}

/** Takes everything a `<button>` does. Doesn't submit a form unless its `type` is `submit`. */
export const Button = ({ variant = 'secondary', className = '', ...props }: ButtonProps) => (
  <button
    type="button"
    className={`h-8 px-3.5 disabled:opacity-60 ${buttonStyle(variant)} ${className}`}
    {...props}
  />
);
