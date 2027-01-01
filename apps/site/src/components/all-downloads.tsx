import { Card } from '@offtab/app-sdk/components/card.tsx';
import type { ReactNode } from 'react';
import type { Downloads } from '../lib/find-downloads';

interface SystemRowProps {
  readonly name: string;
  /** A link for each kind of installer. */
  readonly children: ReactNode;
}

const SystemRow = ({ name, children }: SystemRowProps) => (
  <div className="flex gap-4">
    <dt className="w-24 shrink-0 font-semibold">{name}</dt>
    <dd className="flex flex-wrap gap-x-5 gap-y-1 underline underline-offset-4">{children}</dd>
  </div>
);

export const AllDownloads = ({ downloads }: { readonly downloads: Downloads }) => (
  <details className="mt-4 text-sm">
    <summary className="w-fit cursor-pointer text-muted hover:text-text">All downloads</summary>
    <Card className="mt-3.5 max-w-140">
      <dl className="flex flex-col gap-2.5">
        <SystemRow name="Linux">
          <a href={downloads.deb}>.deb</a>
          <a href={downloads.rpm}>.rpm</a>
          <a href={downloads.appImage}>AppImage</a>
        </SystemRow>
        <SystemRow name="macOS">
          <a href={downloads.macArm}>Apple silicon</a>
          <a href={downloads.macIntel}>Intel</a>
        </SystemRow>
        <SystemRow name="Windows">
          <a href={downloads.windows}>Installer</a>
        </SystemRow>
      </dl>
    </Card>
  </details>
);
