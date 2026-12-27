import type { AppContext } from '@offtab/app-sdk';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import type { AppSummary } from '../../../shared/app-summary';
import { useThemeStore } from '../theme/theme-store';
import { appPagePath } from '../../../shared/app-page-path';
import { createAppNotifications } from '../notifications/app-notifications';
import { createAppNetwork } from './create-app-network';
import { createAppStorage } from './create-app-storage';
import { useNavBadgeStore } from './nav-badge-store';

/** What an app's page can use. It stays the same object, or the page would mount again. */
export const usePageContext = (app: AppSummary, portalContainer: HTMLElement): AppContext => {
  const navigate = useNavigate();
  const { displayName } = app;
  const name = app.name ?? '';
  const version = app.version ?? '';

  return useMemo(
    () => ({
      app: { name, displayName, version },
      getTheme: () => useThemeStore.getState().theme,
      onThemeChange: (listener) =>
        useThemeStore.subscribe(({ theme }, previous) => {
          if (theme !== previous.theme) listener(theme);
        }),
      navigate: (route) => void navigate(appPagePath(name, route)),
      setNavBadge: (count) => {
        void useNavBadgeStore.getState().setBadge(name, count);
      },
      portalContainer,
      ...createAppNotifications(name),
      ...createAppStorage(name),
      ...createAppNetwork(name),
    }),
    [name, displayName, version, navigate, portalContainer],
  );
};
