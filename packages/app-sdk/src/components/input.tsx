import type { ComponentProps } from 'react';

export type InputProps = ComponentProps<'input'>;

/** A text field. Takes everything an `<input>` does. Give it a `<label>` or an `aria-label`. */
export const Input = ({ className = '', ...props }: InputProps) => (
  <input
    className={`h-7.5 min-w-0 rounded-md border border-line bg-bg px-2.5 placeholder:text-muted disabled:opacity-60 aria-invalid:border-danger ${className}`}
    {...props}
  />
);
