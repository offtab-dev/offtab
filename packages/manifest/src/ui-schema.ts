import { z } from 'zod';
import { uiPathSchema } from './app-path.ts';

const pageSchema = z.looseObject({
  route: z
    .string()
    .regex(/^\/(?:[\w-]+(?:\/[\w-]+)*)?$/, 'must start with "/", such as "/" or "/settings"')
    .describe(
      'The page\'s address in the app, such as "/" or "/settings". Letters, numbers, "-" and "_" between slashes. Each page needs its own.',
    ),
  label: z.string().min(1, 'must not be empty').describe("The page's name in the title bar."),
  icon: z.string().optional().describe('A Lucide icon name, such as "CloudRain".'),
  entryPoint: uiPathSchema.optional().describe('Used instead of `ui.entry` for this page.'),
  mountFunction: z
    .string()
    .optional()
    .describe("The name of the function to call, if it isn't `mount`."),
  settings: z
    .boolean()
    .default(false)
    .describe("True for the app's own Settings page. **Manage apps** links to it."),
});

type Page = z.infer<typeof pageSchema>;

const hasUniqueRoutes = (pages: readonly Page[]): boolean =>
  new Set(pages.map((page) => page.route)).size === pages.length;

export const uiSchema = z
  .looseObject({
    entry: uiPathSchema
      .optional()
      .describe('The JavaScript file for the pages. Needed unless each has its own `entryPoint`.'),
    pages: z
      .array(pageSchema)
      .min(1, 'needs at least one page')
      .refine(hasUniqueRoutes, 'must not use the same route twice')
      .describe('One or more pages.'),
    isolation: z
      .enum(['none', 'shadow'])
      .default('none')
      .describe('"shadow" keeps the app\'s styles separate from Offtab\'s.'),
    styles: z.array(uiPathSchema).default([]).describe('Stylesheets for an isolated app.'),
  })
  .refine((ui) => ui.entry !== undefined || ui.pages.every((page) => page.entryPoint), {
    error: 'needs "entry", or an "entryPoint" on every page',
  });
