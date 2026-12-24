import { Folder, RotateCw } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAppsStore } from './apps-store';

const ICON_SIZE = 14;

export const OpenAppsFolderButton = () => (
  <Button onClick={() => void window.offtab.invoke('appsDirectory.open')}>
    <Folder size={ICON_SIZE} aria-hidden="true" />
    Open apps folder
  </Button>
);

export const ManageAppsHeader = ({ path }: { readonly path: string }) => {
  const refresh = useAppsStore((state) => state.refresh);

  const rescan = async (): Promise<void> => {
    await window.offtab.invoke('apps.rescan');
    await refresh();
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="min-w-55 flex-1">
        <h1 className="m-0 text-lg font-semibold">Manage apps</h1>
        <p className="m-0 text-xs text-muted">
          Your apps are in <span className="font-mono text-text">{path}</span>
        </p>
      </div>
      <OpenAppsFolderButton />
      <Button onClick={() => void rescan()}>
        <RotateCw size={ICON_SIZE} aria-hidden="true" />
        Rescan
      </Button>
    </div>
  );
};
