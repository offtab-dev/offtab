import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import { pickAppColor } from '../shared/app-colors';
import type { AppPageSummary, AppSummary } from '../shared/app-summary';
import { approvalFor, isCovered } from './app-approval';
import type { ScannedApp } from './app-scanner';
import { shortenHome } from './apps-directory';
import type { InstalledApp } from './installed-apps';
import { APPS_HOST, SCHEME } from './ui-url';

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

/** Only for an app that's on. Any other is reviewed when it's turned on. */
const asksForMore = (app: InstalledApp | undefined, manifest: Manifest): boolean => {
  if (!app?.isEnabled || !app.approved) return false;
  return !isCovered(app.approved, approvalFor(manifest));
};

const uiFileUrl = (name: string, path: string): string => {
  const parts = path.replace(/^\.\//, '').split('/');
  return `${SCHEME}://${APPS_HOST}/${name}/${parts.map(encodeURIComponent).join('/')}`;
};

const pagesOf = ({ name, ui }: Manifest): AppPageSummary[] =>
  (ui?.pages ?? []).map(({ route, label, entryPoint, mountFunction, settings }) => ({
    route,
    label,
    // The manifest needs one or the other.
    script: uiFileUrl(name, entryPoint ?? ui?.entry ?? ''),
    mountFunction: mountFunction ?? null,
    isSettings: settings,
  }));

const describe = (manifest: Manifest) => {
  const { name, displayName, version, description, color, ui } = manifest;
  return {
    name,
    displayName,
    version,
    description,
    icon: ui?.pages[0]?.icon ?? null,
    chosenColor: color ?? null,
    pages: pagesOf(manifest),
    isIsolated: ui?.isolation === 'shadow',
    styles: (ui?.styles ?? []).map((path) => uiFileUrl(name, path)),
  };
};

/** An installed app stays where it was while its app.json is broken. */
const summariseInvalid = (
  { folder, lastManifest }: ScannedApp,
  location: string,
  problems: readonly string[],
  installed: Installed,
): AppSummary => {
  const state = 'invalid' as const;
  const broken = { folder, location, state, color: null, problems: [...problems] };
  const saved = lastManifest && installed.get(lastManifest.name);
  if (lastManifest && saved?.folder === folder) {
    const { isEnabled } = saved;
    return { ...broken, ...describe(lastManifest), isEnabled, needsReview: false };
  }
  const unknown = {
    name: null,
    version: null,
    description: null,
    icon: null,
    chosenColor: null,
    pages: [],
    isIsolated: false,
    styles: [],
  };
  const off = { isEnabled: false, needsReview: false };
  return { ...broken, ...unknown, ...off, displayName: folder };
};

const summariseFound = (
  scannedApp: ScannedApp,
  location: string,
  foldersByName: ReadonlyMap<string, readonly string[]>,
  installed: Installed,
): AppSummary => {
  const { folder, result } = scannedApp;
  if (!result.ok) return summariseInvalid(scannedApp, location, result.problems, installed);

  const { name } = result.manifest;
  const saved = installed.get(name);
  const summary = { ...describe(result.manifest), folder, location };
  const others = (foldersByName.get(name) ?? []).filter((each) => each !== folder);
  if (others.length > 0) {
    const problem = `Another folder has an app with the same name, "${name}": ${others.join(', ')}`;
    const off = { isEnabled: false, needsReview: false, color: null };
    return { ...summary, ...off, state: 'conflict', problems: [problem] };
  }
  const state = savedStateOf(saved);
  const needsReview = asksForMore(saved, result.manifest);
  const isEnabled = state === 'enabled';
  const color = isEnabled ? (summary.chosenColor ?? pickAppColor(name)) : null;
  return { ...summary, state, isEnabled, color, needsReview, problems: [] };
};

const summariseMissing = (name: string, app: InstalledApp, location: string): AppSummary => ({
  name,
  folder: app.folder,
  location,
  displayName: name,
  version: app.lastSeenVersion,
  description: null,
  icon: null,
  color: null,
  chosenColor: null,
  pages: [],
  isIsolated: false,
  styles: [],
  state: 'missing',
  isEnabled: false,
  needsReview: false,
  problems: [],
});

/** Installed apps whose folder isn't there. */
export const findMissingApps = (
  scanned: readonly ScannedApp[],
  installed: Installed,
): readonly (readonly [name: string, app: InstalledApp])[] => {
  const names = groupFolders(scanned);
  const folders = new Set(scanned.map((app) => app.folder));
  // An app whose app.json was just broken has no name, but its folder shows it's still there.
  return [...installed].filter(([name, app]) => !names.has(name) && !folders.has(app.folder));
};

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
  const missing = findMissingApps(scanned, installed);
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
