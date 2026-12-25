import type { ReactNode } from 'react';

export interface EmptyStateProps {
  readonly title: string;
  /** One short sentence: what to do next. */
  readonly children?: ReactNode;
  /** One or more buttons. */
  readonly actions?: ReactNode;
}

/** Fills the space where a list or page has nothing to show yet. */
export const EmptyState = ({ title, children, actions }: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line px-6 py-12 text-center">
    <h2 className="text-sm font-semibold">{title}</h2>
    {children !== undefined && <p className="max-w-100 text-muted">{children}</p>}
    {actions}
  </div>
);
