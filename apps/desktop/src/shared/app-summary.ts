import { z } from 'zod';

const APP_STATES = ['new', 'enabled', 'disabled', 'invalid', 'conflict', 'missing'] as const;

/** One app, as shown on Manage apps. */
export const appSummarySchema = z.object({
  /** `null` when `app.json` is invalid and Offtab hasn't seen a working one. */
  name: z.string().nullable(),
  /** The folder's name inside the apps directory. */
  folder: z.string(),
  /** The path to show, with `→` and the real folder for a symlink. */
  location: z.string(),
  displayName: z.string(),
  version: z.string().nullable(),
  description: z.string().nullable(),
  /** A Lucide icon name. */
  icon: z.string().nullable(),
  /** Its place in the sidebar. `null` when it has no pages. */
  sidebar: z.object({ section: z.string(), order: z.number() }).nullable(),
  /** `missing` means Offtab knows the app, but its folder has gone. */
  state: z.enum(APP_STATES),
  /** Stays true while an enabled app's `app.json` is broken. */
  isEnabled: z.boolean(),
  /** Why an invalid or conflicting app can't be enabled. */
  problems: z.array(z.string()),
});

export type AppSummary = z.infer<typeof appSummarySchema>;
