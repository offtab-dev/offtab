import { join } from 'node:path';
import { appPagePath } from '../shared/app-page-path';
import { OfftabError } from '../shared/errors';
import type { NewNotification, NotificationTarget } from '../shared/notification';
import type { AppCatalogue } from './app-catalogue';
import type { NotificationStore } from './notification-store';
import type { Popup } from './popup';

const LINK_PROTOCOLS = new Set(['http:', 'https:']);

interface NotifierDeps {
  readonly catalogue: Pick<AppCatalogue, 'find' | 'list'>;
  readonly notifications: Pick<NotificationStore, 'add' | 'markRead'>;
  readonly showPopup: (popup: Popup) => void;
  /** Opens one of Offtab's pages, such as `/apps/hello`. */
  readonly openPage: (path: string) => void;
  readonly openLink: (url: string) => void;
}

export interface Notifier {
  /** Saves a notification from an app that's on, and shows it on the desktop. */
  readonly send: (notification: NewNotification) => void;
}

const checkTarget = (target: NotificationTarget | null): void => {
  if (target?.kind === 'route' && !target.route.startsWith('/')) {
    throw new OfftabError('INVALID_ROUTE', "A notification's route must start with /.");
  }
  if (target?.kind !== 'link') return;
  if (URL.canParse(target.url) && LINK_PROTOCOLS.has(new URL(target.url).protocol)) return;
  throw new OfftabError('INVALID_LINK', "A notification's link must be http or https.");
};

export const createNotifier = ({
  catalogue,
  notifications,
  showPopup,
  openPage,
  openLink,
}: NotifierDeps): Notifier => {
  const open = (app: string, target: NotificationTarget | null): void => {
    if (target?.kind === 'link') openLink(target.url);
    else openPage(appPagePath(app, target?.route));
  };

  const findIcon = (name: string): string | undefined => {
    const app = catalogue.find(name);
    const iconPath = app?.manifest.iconPath;
    return app && iconPath !== undefined ? join(app.path, iconPath) : undefined;
  };

  return {
    send: (notification) => {
      const { app: name, title, body, target } = notification;
      const app = catalogue.list().find((each) => each.name === name && each.isEnabled);
      if (!app) throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
      checkTarget(target);

      const { id } = notifications.add(notification);
      showPopup({
        title: `${app.displayName}: ${title}`,
        body,
        iconPath: findIcon(name),
        onClick: () => {
          notifications.markRead([id]);
          open(name, target);
        },
      });
    },
  };
};
