import type { ReactNode } from 'react';

export interface PageHeaderProps {
  readonly title: string;
  /** A short line under the title. */
  readonly children?: ReactNode;
  /** One or more buttons, on the right. */
  readonly actions?: ReactNode;
}

/** The title at the top of a page. */
export const PageHeader = ({ title, children, actions }: PageHeaderProps) => (
  <header className="flex flex-wrap items-center gap-3">
    <div className="min-w-55 flex-1">
      <h1 className="text-[22px] leading-tight font-bold">{title}</h1>
      {children !== undefined && <p className="text-xs text-muted">{children}</p>}
    </div>
    {actions}
  </header>
);
