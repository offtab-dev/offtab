import type { AppSummary } from '../../../shared/app-summary';

/** An app that has a place in the sidebar. */
export interface SidebarApp {
  readonly name: string;
  readonly summary: AppSummary;
}

export interface SidebarSection {
  readonly title: string;
  readonly apps: readonly SidebarApp[];
}

const orderOf = (app: AppSummary): number => app.sidebar?.order ?? 0;

/** Enabled apps by section. The section with the lowest-ordered app comes first. */
export const groupApps = (apps: readonly AppSummary[]): readonly SidebarSection[] => {
  const sorted = apps.toSorted(
    (one, two) => orderOf(one) - orderOf(two) || one.displayName.localeCompare(two.displayName),
  );
  const sections = new Map<string, readonly SidebarApp[]>();
  for (const summary of sorted) {
    const { name, sidebar, state } = summary;
    if (state !== 'enabled' || name === null || sidebar === null) continue;
    const { section } = sidebar;
    sections.set(section, [...(sections.get(section) ?? []), { name, summary }]);
  }
  return [...sections].map(([title, members]) => ({ title, apps: members }));
};
