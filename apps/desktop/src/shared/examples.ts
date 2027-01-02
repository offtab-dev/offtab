import { APP_COLOR_NAMES } from '@offtab/manifest/app-color-names';
import { z } from 'zod';

/** In the order they're listed. `electron-builder.yml` puts the same ones in the installers. */
export const EXAMPLE_NAMES = [
  'umbrella',
  'sports-news',
  'merge-ready',
  'focus-timer',
  'corkboard',
] as const;

export const exampleNameSchema = z.enum(EXAMPLE_NAMES);

export type ExampleName = z.infer<typeof exampleNameSchema>;

/** An example app that the user can add, from its `app.json`. */
export const exampleSchema = z.object({
  name: exampleNameSchema,
  displayName: z.string(),
  description: z.string(),
  /** A Lucide icon name. */
  icon: z.string().nullable(),
  color: z.enum(APP_COLOR_NAMES).nullable(),
});

export type Example = z.infer<typeof exampleSchema>;
