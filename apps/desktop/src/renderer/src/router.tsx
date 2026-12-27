import { createHashRouter, Navigate } from 'react-router';
import { AppDetailsPage } from './apps/app-details-page';
import { AppPage } from './apps/app-page';
import { ManageAppsPage } from './apps/manage-apps-page';
import { WelcomePage, welcomeLoader } from './pages/welcome-page';
import { SettingsPage, settingsLoader } from './settings/settings-page';
import { AppShell, appShellLoader } from './shell/app-shell';
import type { RouteHandle } from './shell/route-handle';

const crumbs = (...labels: string[]): RouteHandle => ({ crumbs: labels });

/** Hash URLs (`#/settings`), so reloading never asks the protocol for a file that isn't there. */
export const router = createHashRouter([
  {
    path: 'welcome',
    element: <WelcomePage />,
    loader: welcomeLoader,
    HydrateFallback: () => null,
  },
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
        element: <ManageAppsPage />,
      },
      { path: 'apps/:name/*', handle: crumbs('Apps'), element: <AppPage /> },
      {
        path: 'manage/:folder',
        handle: crumbs('Apps', 'Manage apps'),
        element: <AppDetailsPage />,
      },
      {
        path: 'settings',
        handle: crumbs('Settings'),
        element: <SettingsPage />,
        loader: settingsLoader,
      },
    ],
  },
]);
