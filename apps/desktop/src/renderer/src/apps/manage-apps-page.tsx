import type { AppSummary } from '../../../shared/app-summary';
import { AppTile } from './app-tile';
import { useAppsStore } from './apps-store';
import { AppsDirectoryGone, NoApps } from './empty-apps';
import { ManageAppsHeader } from './manage-apps-header';
import { MissingAppDialog } from './missing-app-dialog';
import { ProblemDialog } from './problem-dialog';
import { ReviewDialog } from './review-dialog';
import { useAppSwitch } from './use-app-switch';
import type { AppDialog } from './use-app-switch';
import { useApps } from './use-apps';

const LostListNotice = () => (
  <p role="status" className="m-0 rounded-lg border border-line bg-accent-bg px-3.5 py-2.5">
    Your app list was damaged. Turn your apps on again.
  </p>
);

interface OpenDialogProps {
  readonly dialog: AppDialog;
  readonly onClose: () => void;
}

const OpenDialog = ({ dialog, onClose }: OpenDialogProps) =>
  dialog.kind === 'review' ? (
    <ReviewDialog app={dialog.app} name={dialog.name} onClose={onClose} />
  ) : (
    <ProblemDialog app={dialog.app} problems={dialog.problems} onClose={onClose} />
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
  const { dialog, setDialog, busyFolders, switchApp } = useAppSwitch();

  return (
    <>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3 p-0">
        {apps.map((app) => (
          <AppTile
            key={app.folder}
            app={app}
            isBusy={busyFolders.has(app.folder)}
            onSwitch={(isOn) => {
              switchApp(app, isOn);
            }}
            onShowProblems={() => {
              setDialog({ kind: 'problem', app, problems: app.problems });
            }}
          />
        ))}
      </ul>
      {dialog && (
        <OpenDialog
          dialog={dialog}
          onClose={() => {
            setDialog(undefined);
          }}
        />
      )}
    </>
  );
};

export const ManageAppsPage = () => {
  const { apps, wasReset, directory } = useApps();
  if (!apps || !directory) return null;

  const present = apps.filter((app) => app.state !== 'missing');
  const missing = apps.filter((app) => app.state === 'missing');
  const { path } = directory;

  return (
    <div className="flex max-w-270 flex-col gap-5 px-7 py-6">
      <ManageAppsHeader path={path} />
      {wasReset && <LostListNotice />}
      {directory.state !== 'ready' && <AppsDirectoryGone path={path} />}
      {directory.state === 'ready' && present.length === 0 && <NoApps path={path} />}
      <AppGrid apps={present} />
      <MissingApps apps={missing} />
    </div>
  );
};
