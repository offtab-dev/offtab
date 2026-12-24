import { homedir } from 'node:os';
import { join } from 'node:path';
import type { AppSummary } from '../shared/app-summary';
import type { ScannedApp } from './app-scanner';
import { shortenHome } from './apps-directory';
import type { InstalledApp } from './installed-apps';

type Installed = ReadonlyMap<string, InstalledApp>;

const formatPath = (path: string): string => shortenHome(path, homedir());

const nameOf = ({ result }: ScannedApp): string | undefined =>
  result.ok ? result.manifest.name : undefined;

/** Folders by app name. More than one folder for a name is a conflict. */
const groupFolders = (scanned: readonly ScannedApp[]): ReadonlyMap<string, readonly string[]> => {
  const folders = new Map<string, readonly string[]>();
  for (const app of scanned) {
    const name = nameOf(app);
    if (name !== undefined) folders.set(name, [...(folders.get(name) ?? []), app.folder]);
  }
  return folders;
};

const savedStateOf = (app: InstalledApp | undefined): 'new' | 'enabled' | 'disabled' => {
  if (!app?.approved) return 'new';
  return app.isEnabled ? 'enabled' : 'disabled';
};

const summariseFound = (
  { folder, result }: ScannedApp,
  location: string,
  foldersByName: ReadonlyMap<string, readonly string[]>,
  installed: Installed,
): AppSummary => {
  if (!result.ok) {
    const unknown = { name: null, version: null, description: null, icon: null, sidebar: null };
    const problems = [...result.problems];
    return { ...unknown, folder, location, displayName: folder, state: 'invalid', problems };
  }
  const { name, displayName, version, description, ui } = result.manifest;
  const icon = ui?.pages[0]?.icon ?? null;
  const sidebar = ui ? { section: ui.sidebar.section, order: ui.sidebar.order } : null;
  const summary = { name, folder, location, displayName, version, description, icon, sidebar };
  const others = (foldersByName.get(name) ?? []).filter((each) => each !== folder);
  if (others.length > 0) {
    const problem = `Another folder has an app with the same name, "${name}": ${others.join(', ')}`;
    return { ...summary, state: 'conflict', problems: [problem] };
  }
  return { ...summary, state: savedStateOf(installed.get(name)), problems: [] };
};

const summariseMissing = (name: string, app: InstalledApp, location: string): AppSummary => ({
  name,
  folder: app.folder,
  location,
  displayName: name,
  version: app.lastSeenVersion,
  description: null,
  icon: null,
  sidebar: null,
  state: 'missing',
  problems: [],
});

/** Combines the folders on disk with what Offtab remembers about each app. */
export const summariseApps = (
  scanned: readonly ScannedApp[],
  installed: Installed,
  directory: string,
): readonly AppSummary[] => {
  const locate = (folder: string, linkTarget?: string): string => {
    const location = formatPath(join(directory, folder));
    return linkTarget === undefined ? location : `${location} → ${formatPath(linkTarget)}`;
  };
  const foldersByName = groupFolders(scanned);
  const folders = new Set(scanned.map((app) => app.folder));
  // An app whose app.json was just broken has no name, but its folder shows it's still there.
  const missing = [...installed].filter(
    ([name, app]) => !foldersByName.has(name) && !folders.has(app.folder),
  );
  return [
    ...scanned.map((app) =>
      summariseFound(app, locate(app.folder, app.linkTarget), foldersByName, installed),
    ),
    ...missing.map(([name, app]) => summariseMissing(name, app, locate(app.folder))),
  ];
};

/** Installed apps whose folder was renamed, with the new folder name. */
export const findRenamedApps = (
  scanned: readonly ScannedApp[],
  installed: Installed,
): ReadonlyMap<string, InstalledApp> => {
  const renamed = new Map<string, InstalledApp>();
  for (const [name, [folder, ...others]] of groupFolders(scanned)) {
    const app = installed.get(name);
    if (!app || folder === undefined || others.length > 0 || app.folder === folder) continue;
    renamed.set(name, { ...app, folder });
  }
  return renamed;
};
