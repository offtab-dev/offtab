import { z } from 'zod';
import { appPathSchema } from './app-path.ts';

const DEFAULT_SIDEBAR_ORDER = 10;

const pageSchema = z.looseObject({
  route: z
    .string()
    .regex(/^\/(?:[\w-]+(?:\/[\w-]+)*)?$/, 'must start with "/", such as "/" or "/settings"'),
  label: z.string().min(1, 'must not be empty'),
  icon: z.string().optional().describe('A Lucide icon name, such as "CloudRain".'),
  entryPoint: appPathSchema.optional().describe('Overrides ui.entry for this page.'),
  mountFunction: z.string().optional().describe('The export to call instead of the default.'),
  settings: z.boolean().default(false).describe("True for the app's Settings page."),
});

type Page = z.infer<typeof pageSchema>;

const hasUniqueRoutes = (pages: readonly Page[]): boolean =>
  new Set(pages.map((page) => page.route)).size === pages.length;

export const uiSchema = z
  .looseObject({
    entry: appPathSchema.optional().describe('The JavaScript module that shows the app.'),
    pages: z
      .array(pageSchema)
      .min(1, 'needs at least one page')
      .refine(hasUniqueRoutes, 'must not use the same route twice'),
    sidebar: z
      .looseObject({
        section: z.string().default('Apps'),
        order: z.number().default(DEFAULT_SIDEBAR_ORDER),
      })
      .prefault({}),
    isolation: z
      .enum(['none', 'shadow'])
      .default('none')
      .describe('"shadow" keeps the app\'s styles separate from Offtab\'s.'),
    styles: z.array(appPathSchema).default([]).describe('Stylesheets for an isolated app.'),
  })
  .refine((ui) => ui.entry !== undefined || ui.pages.every((page) => page.entryPoint), {
    error: 'needs "entry", or an "entryPoint" on every page',
  });
