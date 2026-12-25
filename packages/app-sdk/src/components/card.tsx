import type { ComponentProps } from 'react';

export type CardProps = ComponentProps<'div'>;

/** A bordered panel. Takes everything a `<div>` does. */
export const Card = ({ className = '', ...props }: CardProps) => (
  <div className={`rounded-lg border border-line bg-panel p-4 ${className}`} {...props} />
);
