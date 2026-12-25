import { Button, EmptyState } from '@offtab/app-sdk';
import { useNavigate } from 'react-router';
import { OpenAppsFolderButton } from './manage-apps-header';

export const NoApps = ({ path }: { readonly path: string }) => (
  <EmptyState title="No apps yet" actions={<OpenAppsFolderButton />}>
    Copy an app's folder into <span className="font-mono text-text">{path}</span>.
  </EmptyState>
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
