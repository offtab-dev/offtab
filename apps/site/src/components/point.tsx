import type { StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import { Screenshot } from './screenshot';

interface PointProps {
  readonly title: string;
  readonly image: StaticImageData;
  readonly alt: string;
  readonly children: ReactNode;
}

/** One thing Offtab does, beside a screenshot of it. */
export const Point = ({ title, image, alt, children }: PointProps) => (
  <section className="grid gap-6 border-t border-line py-9 md:grid-cols-[300px_1fr] md:gap-14 md:py-12">
    <div>
      <h2 className="text-[26px] leading-tight font-bold tracking-tight">{title}</h2>
      {children}
    </div>
    <Screenshot image={image} alt={alt} isLazy />
  </section>
);

export const PointText = ({ children }: { readonly children: ReactNode }) => (
  <p className="mt-3 text-muted">{children}</p>
);
