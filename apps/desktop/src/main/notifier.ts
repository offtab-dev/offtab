import { join } from 'node:path';
import { appPagePath } from '../shared/app-page-path';
import { OfftabError } from '../shared/errors';
import type { NewNotification, Notification, NotificationTarget } from '../shared/notification';
import type { AppCatalogue, UsableApp } from './app-catalogue';
import type { Logger } from './logger';
import type { NotificationStore } from './notification-store';
import type { Popup } from './popup';
import { shorten } from './shorten';

const MAX_TITLE_LENGTH = 100;
const MAX_BODY_LENGTH = 1000;
const LINK_PROTOCOLS = new Set(['http:', 'https:']);

interface NotifierDeps {
  readonly catalogue: Pick<AppCatalogue, 'find' | 'list'>;
  readonly notifications: Pick<NotificationStore, 'add' | 'getAll' | 'markRead'>;
  /** Notifications are still saved, but don't pop up. */
  readonly isDoNotDisturb: () => boolean;
  readonly showPopup: (popup: Popup) => void;
  /** Opens one of Offtab's pages, such as `/apps/hello`. */
  readonly openPage: (path: string) => void;
  readonly openLink: (url: string) => void;
  readonly logger: Pick<Logger, 'warn'>;
}

export interface Notifier {
  /** Saves a notification from an app that's on, and shows it. Long text is cut short. */
  readonly send: (notification: NewNotification) => void;
  /** Marks a notification read, then opens its link or page. */
  readonly open: (id: string) => void;
}

const checkTarget = (target: NotificationTarget | null): void => {
  if (target?.kind === 'route' && !target.route.startsWith('/')) {
    throw new OfftabError('INVALID_ROUTE', "A notification's route must start with /.");
  }
  if (target?.kind !== 'link') return;
  if (URL.canParse(target.url) && LINK_PROTOCOLS.has(new URL(target.url).protocol)) return;
  throw new OfftabError('INVALID_LINK', "A notification's link must be http or https.");
};

const iconPathOf = (app: UsableApp | undefined): string | undefined => {
  const iconPath = app?.manifest.iconPath;
  if (!app || iconPath === undefined) return undefined;
  return join(app.path, iconPath);
};

const markReadIfPossible = (
  id: string,
  notifications: NotifierDeps['notifications'],
  logger: NotifierDeps['logger'],
): void => {
  try {
    notifications.markRead([id]);
  } catch (error) {
    // Such as a full disk. It can still be opened.
    logger.warn("A notification couldn't be marked read", error);
  }
};

export const createNotifier = ({
  catalogue,
  notifications,
  isDoNotDisturb,
  showPopup,
  openPage,
  openLink,
  logger,
}: NotifierDeps): Notifier => {
  const open = ({ id, app, target }: Notification): void => {
    markReadIfPossible(id, notifications, logger);
    if (target?.kind === 'link') openLink(target.url);
    else openPage(appPagePath(app, target?.route));
  };

  return {
    send: ({ app: name, target, ...text }) => {
      const app = catalogue.list().find((each) => each.name === name && each.isEnabled);
      if (!app) throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
      checkTarget(target);

      const title = shorten(text.title, MAX_TITLE_LENGTH);
      const body = shorten(text.body, MAX_BODY_LENGTH);
      const added = notifications.add({ app: name, title, body, target });
      if (isDoNotDisturb()) return;
      showPopup({
        title: `${app.displayName}: ${title}`,
        body,
        iconPath: iconPathOf(catalogue.find(name)),
        onClick: () => {
          open(added);
        },
      });
    },
    open: (id) => {
      const notification = notifications.getAll().find((each) => each.id === id);
      if (notification) open(notification);
    },
  };
};
