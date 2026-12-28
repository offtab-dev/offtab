import type { ComponentProps } from 'react';

export type InputProps = ComponentProps<'input'>;

/** A text field. Takes everything an `<input>` does. Give it a `<label>` or an `aria-label`. */
export const Input = ({ className = '', ...props }: InputProps) => (
  <input
    className={`h-8 min-w-0 rounded-md bg-control px-2.5 placeholder:text-muted disabled:opacity-60 aria-invalid:inset-ring-2 aria-invalid:inset-ring-danger ${className}`}
    {...props}
  />
);
