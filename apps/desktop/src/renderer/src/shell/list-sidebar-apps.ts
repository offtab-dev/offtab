import type { AppSummary } from '../../../shared/app-summary';

/** An app that has a row in the sidebar. */
export interface SidebarApp {
  readonly name: string;
  readonly summary: AppSummary;
}

/** Enabled apps that have a page, by name. */
export const listSidebarApps = (apps: readonly AppSummary[]): readonly SidebarApp[] =>
  apps
    .toSorted((one, two) => one.displayName.localeCompare(two.displayName))
    .flatMap((summary) => {
      const { name, pages, isEnabled } = summary;
      if (!isEnabled || name === null || pages.length === 0) return [];
      return [{ name, summary }];
    });
