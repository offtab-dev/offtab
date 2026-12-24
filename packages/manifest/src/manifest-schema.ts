import { z } from 'zod';
import { appPathSchema } from './app-path.ts';
import { jobSchema } from './job-schema.ts';
import { uiSchema } from './ui-schema.ts';

const MAX_NAME_LENGTH = 64;
const MIN_PORT = 1024;
const MAX_PORT = 65_535;
const DEFAULT_HOOK_TIMEOUT_SECONDS = 30;
const MAX_HOOK_TIMEOUT_SECONDS = 300;

// The pattern semver.org recommends.
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
const HOST_NAME = /^(?=.{1,253}$)[a-z0-9]+(?:-+[a-z0-9]+)*(?:\.[a-z0-9]+(?:-+[a-z0-9]+)*)*$/;

const nonEmptyString = z.string().min(1, 'must not be empty');
const semverSchema = z.string().regex(SEMVER, 'must be a version such as "1.0.0"');
const hookTimeoutSchema = z
  .int()
  .positive()
  .max(MAX_HOOK_TIMEOUT_SECONDS)
  .default(DEFAULT_HOOK_TIMEOUT_SECONDS)
  .describe('Seconds.');

const backendSchema = z.looseObject({
  entryPoint: appPathSchema,
  type: z.enum(['node', 'python', 'exec']).optional().describe('Worked out if left out.'),
  port: z
    .union([z.literal('auto'), z.int().min(MIN_PORT).max(MAX_PORT)], {
      error: `must be "auto" or a number from ${String(MIN_PORT)} to ${String(MAX_PORT)}`,
    })
    .default('auto'),
  healthCheck: z.string().startsWith('/', 'must start with "/"').default('/health'),
});

const permissionsSchema = z.looseObject({
  notifications: z.boolean().default(false),
  storage: z.boolean().default(false),
  secrets: z.boolean().default(false),
  schedules: z.boolean().default(false),
  backend: z.boolean().default(false),
  network: z
    .array(z.string().regex(HOST_NAME, 'must be a host name only, such as "api.github.com"'))
    .default([])
    .describe('Hosts the app connects to.'),
});

const setupSchema = z.looseObject({
  onInstall: nonEmptyString.optional(),
  onUpdate: nonEmptyString.optional(),
  onEnable: nonEmptyString.optional(),
  onDisable: nonEmptyString.optional(),
  onUninstall: nonEmptyString.optional(),
  onEnableTimeout: hookTimeoutSchema,
  onDisableTimeout: hookTimeoutSchema,
  configSchema: z
    .record(z.string(), z.unknown())
    .optional()
    .describe("A JSON Schema for the app's config."),
});

type Job = z.infer<typeof jobSchema>;

const hasUniqueNames = (jobs: readonly Job[]): boolean =>
  new Set(jobs.map((job) => job.name)).size === jobs.length;

/** `app.json`, version 1. Unknown fields are kept, so newer manifests still load. */
export const manifestSchema = z.looseObject({
  name: z
    .string()
    .max(MAX_NAME_LENGTH)
    .regex(
      /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
      'must be lower-case words joined by hyphens, such as "rain-check"',
    )
    .describe('Identifies the app. Never change it.'),
  version: semverSchema,
  displayName: nonEmptyString,
  description: nonEmptyString,
  author: z.string().optional(),
  license: z.string().optional(),
  tags: z.array(z.string()).default([]),
  minOfftabVersion: semverSchema.optional(),

  ui: uiSchema.optional(),
  backend: backendSchema.optional(),
  crons: z
    .array(jobSchema)
    .refine(hasUniqueNames, 'must not use the same job name twice')
    .default([]),
  permissions: permissionsSchema.prefault({}),
  setup: setupSchema.optional(),

  iconPath: appPathSchema.optional(),
  highlights: z.array(z.string()).default([]),
  screenshots: z.array(appPathSchema).default([]),
  screenshotsDark: z.array(appPathSchema).default([]),
  heroImage: appPathSchema.optional(),
  heroImageDark: appPathSchema.optional(),
});

export type Manifest = z.infer<typeof manifestSchema>;
