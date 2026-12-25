import { z } from 'zod';

/** What opens when the user chooses the notification. */
const targetSchema = z.discriminatedUnion('kind', [
  /** A web page, in the default browser. */
  z.object({ kind: z.literal('link'), url: z.string() }),
  /** One of the app's pages, such as `/settings`. */
  z.object({ kind: z.literal('route'), route: z.string() }),
]);

export const newNotificationSchema = z.object({
  /** The `name` of the app that sent it. */
  app: z.string(),
  title: z.string(),
  body: z.string(),
  target: targetSchema.nullable(),
});

export const notificationSchema = newNotificationSchema.extend({
  id: z.string(),
  /** Milliseconds since 1970. */
  createdAt: z.number().int(),
  isRead: z.boolean(),
});

export type NotificationTarget = z.infer<typeof targetSchema>;
export type Notification = z.infer<typeof notificationSchema>;
export type NewNotification = z.infer<typeof newNotificationSchema>;
