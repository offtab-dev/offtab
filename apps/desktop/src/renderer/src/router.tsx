import { createHashRouter, Navigate } from 'react-router';
import { PlaceholderPage } from './pages/placeholder-page';
import { SettingsPage } from './pages/settings-page';
import { AppShell } from './shell/app-shell';

/** Hash URLs (`#/schedules`), so reloading never asks the protocol for a file that isn't there. */
export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/apps" replace /> },
      {
        path: 'apps',
        element: <PlaceholderPage title="Manage apps">Apps arrive in feature 02.</PlaceholderPage>,
      },
      {
        path: 'schedules',
        element: (
          <PlaceholderPage title="Schedules">Schedules arrive in feature 07.</PlaceholderPage>
        ),
      },
      {
        path: 'notifications',
        element: (
          <PlaceholderPage title="Notifications">
            Notifications arrive in feature 04.
          </PlaceholderPage>
        ),
      },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
]);
