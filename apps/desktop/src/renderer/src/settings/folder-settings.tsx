import { Button, SettingsCard, SettingsRow, SettingsSection } from '@offtab/app-sdk';
import { useAppsStore } from '../apps/apps-store';
import { NodeSelect } from './node-select';
import { SandboxSelect } from './sandbox-select';
import type { SandboxStatus } from './sandbox-select';
import { useAction } from './use-action';

interface PathProps {
  readonly path: string;
  readonly problem: string | undefined;
}

const Path = ({ path, problem }: PathProps) => (
  <>
    <span className="font-mono">{path}</span>
    {problem !== undefined && (
      <span role="alert" className="block text-danger">
        {problem}
      </span>
    )}
  </>
);

const AppsDirectoryRow = () => {
  const { directory, refresh } = useAppsStore();
  const { isBusy, problem, run } = useAction();

  const change = async (): Promise<void> => {
    const { path } = await window.offtab.invoke('appsDirectory.browse');
    if (path === null) return;
    await window.offtab.invoke('appsDirectory.choose', { path });
    await refresh();
  };

  return (
    <SettingsRow
      label="Apps directory"
      description={<Path path={directory?.path ?? ''} problem={problem} />}
    >
      <Button disabled={isBusy} onClick={() => void run(change)}>
        Change…
      </Button>
      <Button
        aria-label="Open apps directory"
        disabled={isBusy}
        onClick={() => void run(() => window.offtab.invoke('appsDirectory.open'))}
      >
        Open
      </Button>
    </SettingsRow>
  );
};

const DataFolderRow = ({ path }: Pick<PathProps, 'path'>) => {
  const { isBusy, problem, run } = useAction();
  return (
    <SettingsRow label="Data folder" description={<Path path={path} problem={problem} />}>
      <Button
        aria-label="Open data folder"
        disabled={isBusy}
        onClick={() => void run(() => window.offtab.invoke('dataFolder.open'))}
      >
        Open
      </Button>
    </SettingsRow>
  );
};

interface FolderSettingsProps {
  readonly dataFolder: string;
  readonly sandbox: SandboxStatus;
}

export const FolderSettings = ({ dataFolder, sandbox }: FolderSettingsProps) => (
  <SettingsSection title="Apps">
    <SettingsCard>
      <AppsDirectoryRow />
      <SandboxSelect saved={sandbox} />
      <NodeSelect />
      <DataFolderRow path={dataFolder} />
    </SettingsCard>
  </SettingsSection>
);
