import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { OpenAppsFolderButton } from './manage-apps-header';

interface EmptyPanelProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly action: ReactNode;
}

const EmptyPanel = ({ title, children, action }: EmptyPanelProps) => (
  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line px-6 py-12 text-center">
    <h2 className="m-0 text-sm font-semibold">{title}</h2>
    <p className="m-0 max-w-100 text-muted">{children}</p>
    {action}
  </div>
);

export const NoApps = ({ path }: { readonly path: string }) => (
  <EmptyPanel title="No apps yet" action={<OpenAppsFolderButton />}>
    Copy an app's folder into <span className="font-mono text-text">{path}</span>.
  </EmptyPanel>
);

/** Shown when the apps directory goes while Offtab is running. */
export const AppsDirectoryGone = ({ path }: { readonly path: string }) => {
  const navigate = useNavigate();
  return (
    <EmptyPanel
      title="Your apps directory is missing"
      action={<Button onClick={() => void navigate('/welcome')}>Choose a folder</Button>}
    >
      Offtab can't find <span className="font-mono text-text">{path}</span>.
    </EmptyPanel>
  );
};
