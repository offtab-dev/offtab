import type { ReactNode } from 'react';

interface PlaceholderPageProps {
  readonly title: string;
  readonly children: ReactNode;
}

/** A page whose real content arrives in a later feature. */
export const PlaceholderPage = ({ title, children }: PlaceholderPageProps) => {
  return (
    <div className="flex flex-col gap-1 px-7 py-6">
      <h1 className="m-0 text-lg font-semibold">{title}</h1>
      <p className="m-0 text-muted">{children}</p>
    </div>
  );
};
