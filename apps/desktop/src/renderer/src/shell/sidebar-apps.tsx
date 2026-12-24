import { useAppSwitchStore } from '../apps/app-switch-store';
import { useAppsStore } from '../apps/apps-store';
import { AppRow } from './app-row';
import { groupApps } from './group-apps';

const SectionTitle = ({ children }: { readonly children: string }) => (
  <h2 className="m-0 truncate px-2.5 py-1 text-[11px] font-medium tracking-wide text-muted uppercase">
    {children}
  </h2>
);

const NoRows = () => (
  <div>
    <SectionTitle>Apps</SectionTitle>
    <p className="m-0 px-2.5 pb-2 text-muted">No apps turned on.</p>
  </div>
);

/** A row for each enabled app, in the sections their manifests ask for. */
export const SidebarApps = ({ isCollapsed }: { readonly isCollapsed: boolean }) => {
  const apps = useAppsStore((state) => state.apps) ?? [];
  const busyFolders = useAppSwitchStore((state) => state.busyFolders);
  // A row goes as soon as its app is turned off, while onDisable still runs.
  const sections = groupApps(apps.filter((app) => !busyFolders.has(app.folder)));
  if (sections.length === 0) return isCollapsed ? null : <NoRows />;

  return (
    <div className="flex min-h-0 flex-col gap-2 overflow-y-auto pb-1">
      {sections.map((section) => (
        <section key={section.title} aria-label={section.title} className="flex flex-col gap-1">
          {!isCollapsed && <SectionTitle>{section.title}</SectionTitle>}
          {section.apps.map((app) => (
            <AppRow key={app.name} app={app} isCollapsed={isCollapsed} />
          ))}
        </section>
      ))}
    </div>
  );
};
