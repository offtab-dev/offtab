import { useAppSwitchStore } from '../apps/app-switch-store';
import { useAppsStore } from '../apps/apps-store';
import { AppRow } from './app-row';
import { listSidebarApps } from './list-sidebar-apps';

const Title = () => (
  <h2 className="m-0 truncate px-2.5 py-1 text-[11px] font-medium tracking-wide text-muted uppercase">
    Apps
  </h2>
);

const NoRows = () => (
  <div>
    <Title />
    <p className="m-0 px-2.5 pb-2 text-muted">No apps turned on.</p>
  </div>
);

/** A row for each enabled app. Apps can't add anything else to the sidebar. */
export const SidebarApps = ({ isCollapsed }: { readonly isCollapsed: boolean }) => {
  const apps = useAppsStore((state) => state.apps) ?? [];
  const busyFolders = useAppSwitchStore((state) => state.busyFolders);
  // A row goes as soon as its app is turned off, while onDisable still runs.
  const rows = listSidebarApps(apps.filter((app) => !busyFolders.has(app.folder)));
  if (rows.length === 0) return isCollapsed ? null : <NoRows />;

  return (
    <section aria-label="Apps" className="flex min-h-0 flex-col gap-1 overflow-y-auto pb-1">
      {!isCollapsed && <Title />}
      {rows.map((app) => (
        <AppRow key={app.name} app={app} isCollapsed={isCollapsed} />
      ))}
    </section>
  );
};
