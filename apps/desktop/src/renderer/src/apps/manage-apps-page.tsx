import { useState } from 'react';
import type { AppSummary } from '../../../shared/app-summary';
import { AddAppDialog } from './add-app-dialog';
import type { WayToAdd } from './add-app-dialog';
import { useAppSwitchStore } from './app-switch-store';
import { AppTile } from './app-tile';
import { useAppsStore } from './apps-store';
import { AppsDirectoryGone, NoApps } from './empty-apps';
import { ManageAppsHeader } from './manage-apps-header';
import { MissingAppDialog } from './missing-app-dialog';

const LostListNotice = () => (
  <p role="status" className="m-0 rounded-lg bg-accent-bg px-4 py-3">
    Your app list was damaged. Turn your apps on again.
  </p>
);

const MissingApps = ({ apps }: { readonly apps: readonly AppSummary[] }) => {
  const postponed = useAppsStore((state) => state.postponed);
  const postpone = useAppsStore((state) => state.postpone);
  const app = apps.find(({ name }) => name !== null && !postponed.has(name));
  if (!app?.name) return null;

  const { name, location } = app;
  return (
    <MissingAppDialog
      key={name}
      name={name}
      location={location}
      onLater={() => {
        postpone(name);
      }}
    />
  );
};

const AppGrid = ({ apps }: { readonly apps: readonly AppSummary[] }) => {
  const { busyFolders, switchApp } = useAppSwitchStore();

  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-3 p-0">
      {apps.map((app) => (
        <AppTile
          key={app.folder}
          app={app}
          isBusy={busyFolders.has(app.folder)}
          onSwitch={(isOn) => void switchApp(app, isOn)}
        />
      ))}
    </ul>
  );
};

export const ManageAppsPage = () => {
  const { apps, wasReset, directory } = useAppsStore();
  const [wayToAdd, setWayToAdd] = useState<WayToAdd>();
  if (!apps || !directory) return null;

  const present = apps.filter((app) => app.state !== 'missing');
  const missing = apps.filter((app) => app.state === 'missing');
  const { path } = directory;
  const isReady = directory.state === 'ready';
  const add = (): void => {
    setWayToAdd('new');
  };
  const tryExample = (): void => {
    setWayToAdd('example');
  };

  return (
    <div className="flex max-w-270 flex-col gap-5 px-7 pt-2 pb-7">
      <ManageAppsHeader hasApps={present.length > 0} onAdd={isReady ? add : undefined} />
      {wasReset && <LostListNotice />}
      {!isReady && <AppsDirectoryGone path={path} />}
      {isReady && present.length === 0 && (
        <NoApps path={path} onAdd={add} onTryExample={tryExample} />
      )}
      <AppGrid apps={present} />
      <MissingApps apps={missing} />
      {wayToAdd && (
        <AddAppDialog
          firstWay={wayToAdd}
          directory={path}
          onClose={() => {
            setWayToAdd(undefined);
          }}
        />
      )}
    </div>
  );
};
