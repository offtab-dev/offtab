import { useMatches } from 'react-router';
import { useAppsStore } from '../apps/apps-store';

/** Extra data on a route. `crumbs` are the breadcrumb labels shown in the title bar. */
export interface RouteHandle {
  readonly crumbs: readonly string[];
  /** Shown after the app's name, for one of Offtab's own pages about an app. */
  readonly appCrumb?: string;
}

/** Breadcrumb labels for the current page, from the deepest route that has them. */
export const useCrumbs = (): readonly string[] => {
  const matches = useMatches();
  const { name: appName, '*': rest = '' } = matches.at(-1)?.params ?? {};
  const app = useAppsStore((state) => state.apps?.find((each) => each.name === appName));

  const handles = matches.map((match) => match.handle as RouteHandle | undefined);
  const { crumbs = [], appCrumb } = handles.findLast((handle) => handle !== undefined) ?? {};
  if (!app) return crumbs;
  if (appCrumb !== undefined) return [...crumbs, app.displayName, appCrumb];

  const page = app.pages.length > 1 && app.pages.find(({ route }) => route === `/${rest}`);
  return [...crumbs, app.displayName, ...(page ? [page.label] : [])];
};
