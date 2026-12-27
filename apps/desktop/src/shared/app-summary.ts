import { z } from 'zod';

const APP_STATES = ['new', 'enabled', 'disabled', 'invalid', 'conflict', 'missing'] as const;

const appPageSchema = z.object({
  /** Such as `/` or `/settings`. */
  route: z.string(),
  label: z.string(),
  /** The page's module, at `offtab://apps/{name}/ui/...`. */
  script: z.string(),
  /** The export to call, if it isn't the usual one. */
  mountFunction: z.string().nullable(),
  /** Whether it's the app's own Settings page. */
  isSettings: z.boolean(),
});

export type AppPageSummary = z.infer<typeof appPageSchema>;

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
  pages: z.array(appPageSchema),
  /** Whether its pages are in a shadow root, apart from Offtab's styles. */
  isIsolated: z.boolean(),
  /** An isolated app's stylesheets, at `offtab://apps/{name}/ui/...`. */
  styles: z.array(z.string()),
  /** Its place in the sidebar. `null` when it has no pages. */
  sidebar: z.object({ section: z.string(), order: z.number() }).nullable(),
  /** `missing` means Offtab knows the app, but its folder has gone. */
  state: z.enum(APP_STATES),
  /** Stays true while an enabled app's `app.json` is broken. */
  isEnabled: z.boolean(),
  /** Whether it's on, and asks for more than the user agreed to. It keeps what it had. */
  needsReview: z.boolean(),
  /** Whether an open page reloads when the app's files change. */
  isDevMode: z.boolean(),
  /** Why an invalid or conflicting app can't be enabled. */
  problems: z.array(z.string()),
});

export type AppSummary = z.infer<typeof appSummarySchema>;
