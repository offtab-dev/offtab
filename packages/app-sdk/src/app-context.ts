import type { AppNetwork } from './app-network.ts';
import type { AppNotifications } from './app-notifications.ts';
import type { AppSecrets } from './app-secrets.ts';
import type { AppStorage } from './app-storage.ts';

export interface AppInfo {
  /** The `name` in `app.json`. */
  readonly name: string;
  readonly displayName: string;
  readonly version: string;
}

export type Theme = 'dark' | 'light';

/** What Offtab gives each page. The React hooks read the same object. */
export interface AppContext extends AppNotifications, AppStorage, AppSecrets, AppNetwork {
  readonly app: AppInfo;
  readonly getTheme: () => Theme;
  /** Calls `listener` when the theme changes. Returns a function that stops it. */
  readonly onThemeChange: (listener: (theme: Theme) => void) => () => void;
  /** Opens another of the app's pages, such as `/settings`. */
  readonly navigate: (route: string) => void;
  /**
   * Shows a number, or a short word such as "Live", beside the app in the sidebar, until the app
   * changes it. 0 or empty text removes it.
   */
  readonly setNavBadge: (badge: number | string) => void;
  /** Where to put menus and dialogs, so your app's colour and styles reach them. */
  readonly portalContainer: HTMLElement;
}

/** What a page exports when it isn't a React component. May return a function that cleans up. */
export type Mount = (element: HTMLElement, context: AppContext) => unknown;
