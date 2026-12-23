import { createHashRouter, Navigate } from 'react-router';
import { PlaceholderPage } from './pages/placeholder-page';
import { SettingsPage } from './pages/settings-page';
import { AppShell, appShellLoader } from './shell/app-shell';
import type { RouteHandle } from './shell/route-handle';

const crumbs = (...labels: string[]): RouteHandle => ({ crumbs: labels });

/** Hash URLs (`#/schedules`), so reloading never asks the protocol for a file that isn't there. */
export const router = createHashRouter([
  {
    element: <AppShell />,
    loader: appShellLoader,
    // Nothing to show while the shell loads: the window stays hidden until the first paint.
    HydrateFallback: () => null,
    children: [
      { index: true, element: <Navigate to="/apps" replace /> },
      {
        path: 'apps',
        handle: crumbs('Apps', 'Manage apps'),
        element: <PlaceholderPage title="Manage apps">Apps arrive in feature 02.</PlaceholderPage>,
      },
      {
        path: 'schedules',
        handle: crumbs('Schedules'),
        element: (
          <PlaceholderPage title="Schedules">Schedules arrive in feature 07.</PlaceholderPage>
        ),
      },
      {
        path: 'notifications',
        handle: crumbs('Notifications'),
        element: (
          <PlaceholderPage title="Notifications">
            Notifications arrive in feature 04.
          </PlaceholderPage>
        ),
      },
      { path: 'settings', handle: crumbs('Settings'), element: <SettingsPage /> },
    ],
  },
]);
