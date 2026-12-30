import type { AppSummary } from '../../../shared/app-summary';
import { findNameProblem, toAppName } from '../../../shared/new-app-name';

interface NewAppDescription {
  /** Where the app will go. */
  readonly location?: string;
  /** Why the user can't have this name. */
  readonly problem?: string;
}

/** What to say about a new app's name while the user types it. Says nothing until they start. */
export const describeNewApp = (
  typed: string,
  directory: string,
  apps: readonly Pick<AppSummary, 'name'>[],
): NewAppDescription => {
  if (typed.trim() === '') return {};
  const name = toAppName(typed);
  const problem = findNameProblem(name);
  if (problem !== undefined) return { problem };
  if (apps.some((app) => app.name === name)) {
    return { problem: `You already have an app called ${name}.` };
  }
  const separator = directory.includes('\\') ? '\\' : '/';
  return { location: `${directory}${separator}${name}` };
};
