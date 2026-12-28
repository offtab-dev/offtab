import type { ComponentProps } from 'react';

export type CardProps = ComponentProps<'div'>;

/** A panel on the page. Takes everything a `<div>` does. */
export const Card = ({ className = '', ...props }: CardProps) => (
  <div className={`rounded-lg bg-panel p-4 ${className}`} {...props} />
);
