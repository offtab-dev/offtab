import { useEffect, useSyncExternalStore } from 'react';
import type { AppContext, AppInfo, Theme } from './app-context.ts';
import type { AppNetwork } from './app-network.ts';
import type { AppNotifications } from './app-notifications.ts';
import type { AppSecrets } from './app-secrets.ts';
import type { AppStorage } from './app-storage.ts';
import { useAppContext } from './offtab-provider.ts';

/** The app's `name`, `displayName` and `version`. */
export const useAppInfo = (): AppInfo => useAppContext().app;

/** Offtab's theme. The component renders again when it changes. */
export const useTheme = (): Theme => {
  const { onThemeChange, getTheme } = useAppContext();
  return useSyncExternalStore(onThemeChange, getTheme);
};

/** A function that opens another of the app's pages, such as `/settings`. */
export const useNavigate = (): AppContext['navigate'] => useAppContext().navigate;

/**
 * Shows a number, or a short word such as "Live", beside the app in the sidebar. It stays after the
 * page closes. 0 or empty text removes it.
 */
export const useNavBadge = (badge: number | string): void => {
  const { setNavBadge } = useAppContext();
  useEffect(() => {
    setNavBadge(badge);
  }, [setNavBadge, badge]);
};

/** `notify` and the other notification calls. They stay the same between renders. */
export const useNotifications = (): AppNotifications => useAppContext();

/** `getAppConfig`, `getData` and the calls that change them. They stay the same between renders. */
export const useStorage = (): AppStorage => useAppContext();

/** `hasSecret`, `setSecret` and `deleteSecret`. They stay the same between renders. */
export const useSecrets = (): AppSecrets => useAppContext();

/** `fetch`, for calling websites and APIs. It stays the same between renders. */
export const useNetwork = (): AppNetwork => useAppContext();

/** Where to put menus and dialogs, so your app's colour and styles reach them. */
export const usePortalContainer = (): HTMLElement => useAppContext().portalContainer;
