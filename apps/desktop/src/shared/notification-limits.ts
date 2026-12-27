import { z } from 'zod';

/* eslint-disable @typescript-eslint/no-magic-numbers -- The names say what they are. */
export const HISTORY_DAYS = [7, 30, 90] as const;
export const HISTORY_COUNTS = [500, 1000, 5000] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** How many notifications Offtab keeps, and for how long. */
export const notificationLimitsSchema = z.object({
  days: z.literal(HISTORY_DAYS),
  count: z.literal(HISTORY_COUNTS),
});

export type NotificationLimits = z.infer<typeof notificationLimitsSchema>;

export const DEFAULT_NOTIFICATION_LIMITS: NotificationLimits = { days: 30, count: 1000 };
