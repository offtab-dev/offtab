import { expect, it } from 'vitest';
import type { AppSummary } from '../../../shared/app-summary';
import { listSidebarApps } from './list-sidebar-apps';

const PAGE = { route: '/', label: 'Home', script: '', mountFunction: null, isSettings: false };

const appWith = (name: string, changes: Partial<AppSummary> = {}): AppSummary => ({
  name,
  folder: name,
  location: name,
  displayName: name,
  version: '1.0.0',
  description: null,
  icon: null,
  color: null,
  chosenColor: null,
  pages: [PAGE],
  isIsolated: false,
  styles: [],
  state: 'enabled',
  isEnabled: true,
  needsReview: false,
  problems: [],
  ...changes,
});

it('sorts by the name people see', () => {
  const apps = [appWith('one', { displayName: 'Zebra' }), appWith('two', { displayName: 'apple' })];
  expect(listSidebarApps(apps).map(({ name }) => name)).toEqual(['two', 'one']);
});

it('leaves out apps that are off or have no pages', () => {
  const apps = [
    appWith('off', { state: 'disabled', isEnabled: false }),
    appWith('no-pages', { pages: [] }),
  ];
  expect(listSidebarApps(apps)).toEqual([]);
});
