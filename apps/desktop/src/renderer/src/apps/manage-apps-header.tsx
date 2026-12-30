import { Button, PageHeader } from '@offtab/app-sdk';
import { Folder, Plus, RotateCw } from 'lucide-react';
import { useAppsStore } from './apps-store';

const ICON_SIZE = 14;

export const OpenAppsFolderButton = () => (
  <Button onClick={() => void window.offtab.invoke('appsDirectory.open')}>
    <Folder size={ICON_SIZE} aria-hidden="true" />
    Open apps folder
  </Button>
);

interface AddAppButtonProps {
  readonly variant: 'primary' | 'secondary';
  readonly onClick: () => void;
}

export const AddAppButton = ({ variant, onClick }: AddAppButtonProps) => (
  <Button variant={variant} onClick={onClick}>
    <Plus size={ICON_SIZE} aria-hidden="true" />
    Add app
  </Button>
);

interface ManageAppsHeaderProps {
  readonly path: string;
  readonly hasApps: boolean;
  /** Without it, there's no button to add an app. */
  readonly onAdd: (() => void) | undefined;
}

export const ManageAppsHeader = ({ path, hasApps, onAdd }: ManageAppsHeaderProps) => {
  const refresh = useAppsStore((state) => state.refresh);

  const rescan = async (): Promise<void> => {
    await window.offtab.invoke('apps.rescan');
    await refresh();
  };

  return (
    <PageHeader
      title="Manage apps"
      actions={
        <>
          <OpenAppsFolderButton />
          <Button onClick={() => void rescan()}>
            <RotateCw size={ICON_SIZE} aria-hidden="true" />
            Rescan
          </Button>
          {onAdd && <AddAppButton variant={hasApps ? 'primary' : 'secondary'} onClick={onAdd} />}
        </>
      }
    >
      Your apps are in <span className="font-mono text-text">{path}</span>.
      {hasApps && ' Click an app to see its settings.'}
    </PageHeader>
  );
};
