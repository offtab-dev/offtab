import { expect, it } from 'vitest';
import type { AppSummary } from '../../../shared/app-summary';
import { groupApps } from './group-apps';

const appWith = (name: string, changes: Partial<AppSummary> = {}): AppSummary => ({
  name,
  folder: name,
  location: name,
  displayName: name,
  version: '1.0.0',
  description: null,
  icon: null,
  pages: [],
  isIsolated: false,
  styles: [],
  sidebar: { section: 'Apps', order: 10 },
  state: 'enabled',
  isEnabled: true,
  isDevMode: false,
  needsReview: false,
  problems: [],
  ...changes,
});

const namesBySection = (apps: readonly AppSummary[]) =>
  groupApps(apps).map(({ title, apps: members }) => [title, members.map(({ name }) => name)]);

it('groups by section, then sorts by order and name', () => {
  const apps = [
    appWith('late', { sidebar: { section: 'Apps', order: 20 } }),
    appWith('tool', { sidebar: { section: 'Tools', order: 15 } }),
    appWith('beta'),
    appWith('alpha'),
    appWith('first', { sidebar: { section: 'Apps', order: -1 } }),
  ];
  expect(namesBySection(apps)).toEqual([
    ['Apps', ['first', 'alpha', 'beta', 'late']],
    ['Tools', ['tool']],
  ]);
});

it('leaves out apps that are off or have no pages', () => {
  const apps = [
    appWith('off', { state: 'disabled', isEnabled: false }),
    appWith('no-pages', { sidebar: null }),
  ];
  expect(groupApps(apps)).toEqual([]);
});
