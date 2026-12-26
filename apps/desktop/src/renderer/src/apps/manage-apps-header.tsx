import { Button, PageHeader } from '@offtab/app-sdk';
import { Folder, RotateCw } from 'lucide-react';
import { useAppsStore } from './apps-store';

const ICON_SIZE = 14;

export const OpenAppsFolderButton = () => (
  <Button onClick={() => void window.offtab.invoke('appsDirectory.open')}>
    <Folder size={ICON_SIZE} aria-hidden="true" />
    Open apps folder
  </Button>
);

interface ManageAppsHeaderProps {
  readonly path: string;
  readonly hasApps: boolean;
}

export const ManageAppsHeader = ({ path, hasApps }: ManageAppsHeaderProps) => {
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
        </>
      }
    >
      Your apps are in <span className="font-mono text-text">{path}</span>.
      {hasApps && ' Click an app to see its settings.'}
    </PageHeader>
  );
};
