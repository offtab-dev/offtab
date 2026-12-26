import { useMatches } from 'react-router';
import { useAppsStore } from '../apps/apps-store';

/** Extra data on a route. `crumbs` are the breadcrumb labels shown in the title bar. */
export interface RouteHandle {
  readonly crumbs: readonly string[];
}

/** Breadcrumb labels for the current page, from the deepest route that has them. */
export const useCrumbs = (): readonly string[] => {
  const matches = useMatches();
  const { name: appName, folder, '*': rest = '' } = matches.at(-1)?.params ?? {};
  const app = useAppsStore((state) =>
    state.apps?.find((each) =>
      folder === undefined ? each.name === appName : each.folder === folder,
    ),
  );

  const handles = matches.map((match) => match.handle as RouteHandle | undefined);
  const crumbs = handles.findLast((handle) => handle !== undefined)?.crumbs ?? [];
  if (!app) return crumbs;
  if (folder !== undefined) return [...crumbs, app.displayName];

  const page = app.pages.length > 1 && app.pages.find(({ route }) => route === `/${rest}`);
  return [...crumbs, app.displayName, ...(page ? [page.label] : [])];
};
