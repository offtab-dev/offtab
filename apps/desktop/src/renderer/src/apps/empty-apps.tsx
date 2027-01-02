import { Button, EmptyState } from '@offtab/app-sdk';
import { useNavigate } from 'react-router';
import { AddAppButton, OpenAppsFolderButton } from './manage-apps-header';
import { TryExample } from './try-example';

interface NoAppsProps {
  readonly path: string;
  readonly onAdd: () => void;
  readonly onTryExample: () => void;
}

export const NoApps = ({ path, onAdd, onTryExample }: NoAppsProps) => (
  <>
    <EmptyState
      title="No apps yet"
      actions={
        <div className="flex gap-2">
          <OpenAppsFolderButton />
          <AddAppButton variant="primary" onClick={onAdd} />
        </div>
      }
    >
      Add a new app, or copy an app's folder into{' '}
      <span className="font-mono text-text">{path}</span>.
    </EmptyState>
    <TryExample className="text-center" onClick={onTryExample} />
  </>
);

/** Shown when the apps directory goes while Offtab is running. */
export const AppsDirectoryGone = ({ path }: { readonly path: string }) => {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="Your apps directory is missing"
      actions={<Button onClick={() => void navigate('/welcome')}>Choose a folder</Button>}
    >
      Offtab can't find <span className="font-mono text-text">{path}</span>.
    </EmptyState>
  );
};
