import { useMatches } from 'react-router';

/** Extra data on a route. `crumbs` are the breadcrumb labels shown in the title bar. */
export interface RouteHandle {
  readonly crumbs: readonly string[];
}

/** Breadcrumb labels for the current page, from the deepest route that has them. */
export const useCrumbs = (): readonly string[] => {
  const handles = useMatches().map((match) => match.handle as RouteHandle | undefined);
  return handles.findLast((handle) => handle !== undefined)?.crumbs ?? [];
};
