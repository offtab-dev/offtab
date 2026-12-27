import { z } from 'zod';
import { OfftabError } from './errors';
import type { Notification, NotificationTarget } from './notification';

const textSchema = z.object({
  title: z.string(),
  body: z.string(),
  /** A web page to open in the browser. */
  link: z.string().optional(),
  /** One of the app's pages to open, such as `/settings`. */
  route: z.string().optional(),
});

/** A notification as an app sends it. */
export const notifyOptionsSchema = textSchema;

/** A notification as the app that sent it sees it. */
export const appNotificationSchema = textSchema.extend({
  id: z.string(),
  /** Milliseconds since 1970. */
  createdAt: z.number().int(),
  isRead: z.boolean(),
});

interface Opens {
  readonly link?: string | undefined;
  readonly route?: string | undefined;
}

export const targetOf = ({ link, route }: Opens): NotificationTarget | null => {
  if (link !== undefined && route !== undefined) {
    throw new OfftabError('INVALID_TARGET', 'Give a notification a link or a route, not both.');
  }
  if (link !== undefined) return { kind: 'link', url: link };
  if (route !== undefined) return { kind: 'route', route };
  return null;
};

export const toAppNotification = (notification: Notification) => {
  const { id, title, body, target, createdAt, isRead } = notification;
  return {
    id,
    title,
    body,
    ...(target?.kind === 'link' && { link: target.url }),
    ...(target?.kind === 'route' && { route: target.route }),
    createdAt,
    isRead,
  };
};
