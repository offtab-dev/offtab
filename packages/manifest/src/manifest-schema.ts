import { z } from 'zod';
import { APP_COLOR_NAMES } from './app-color-names.ts';
import { appPathSchema } from './app-path.ts';
import { findSchemaProblem } from './config-schema.ts';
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
  .default(DEFAULT_HOOK_TIMEOUT_SECONDS);

const backendSchema = z.looseObject({
  entryPoint: appPathSchema.describe('The file to run.'),
  type: z
    .enum(['node', 'python', 'exec'])
    .optional()
    .describe('How to run it. Worked out from the file if left out.'),
  port: z
    .union([z.literal('auto'), z.int().min(MIN_PORT).max(MAX_PORT)], {
      error: `must be "auto" or a number from ${String(MIN_PORT)} to ${String(MAX_PORT)}`,
    })
    .default('auto')
    .describe('"auto" picks a free port. Or give a number from 1024 to 65535.'),
  healthCheck: z
    .string()
    .startsWith('/', 'must start with "/"')
    .default('/health')
    .describe('The path Offtab asks to see if the backend is ready.'),
});

const permissionsSchema = z.looseObject({
  notifications: z.boolean().default(false).describe('Send notifications.'),
  storage: z.boolean().default(false).describe('Save data on the computer.'),
  secrets: z.boolean().default(false).describe('Store secrets, such as access tokens.'),
  backend: z.boolean().default(false).describe('Run a program in the background.'),
  network: z
    .array(z.string().regex(HOST_NAME, 'must be a host name only, such as "api.github.com"'))
    .default([])
    .describe(
      'Host names the app\'s pages connect to, such as "api.github.com". No "https://" or port.',
    ),
});

const setupSchema = z.looseObject({
  onInstall: nonEmptyString.optional().describe('Runs the first time the app is turned on.'),
  onUpdate: nonEmptyString.optional().describe('Runs when `version` changes.'),
  onEnable: nonEmptyString.optional().describe('Runs each time the app is turned on.'),
  onDisable: nonEmptyString.optional().describe('Runs each time the app is turned off.'),
  onUninstall: nonEmptyString
    .optional()
    .describe('Runs when the user changes to an apps folder without the app.'),
  onEnableTimeout: hookTimeoutSchema.describe('Seconds `onEnable` may take, up to 300.'),
  onDisableTimeout: hookTimeoutSchema.describe('Seconds `onDisable` may take, up to 300.'),
  configSchema: z
    .record(z.string(), z.unknown())
    .superRefine((schema, context) => {
      const problem = findSchemaProblem(schema);
      if (problem === undefined) return;
      context.addIssue(`must be a JSON Schema that Offtab can use (${problem})`);
    })
    .optional()
    .describe("A JSON Schema for the app's settings: their defaults, and what's allowed."),
});

/** `app.json`, version 1. Unknown fields are kept, so newer manifests still load. */
export const manifestSchema = z.looseObject({
  name: z
    .string()
    .max(MAX_NAME_LENGTH)
    .regex(
      /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
      'must be lower-case words joined by hyphens, such as "rain-check"',
    )
    .describe(
      'Identifies the app, such as "rain-check". Never change it. Lower-case letters, numbers and single hyphens, starting with a letter, up to 64 characters.',
    ),
  version: semverSchema.describe(
    'Such as "1.0.0" or "1.1.0-beta.1". Changing it runs `setup.onUpdate`.',
  ),
  displayName: nonEmptyString.describe('The name people see.'),
  description: nonEmptyString.describe('One short sentence, shown on Manage apps.'),
  color: z
    .enum(APP_COLOR_NAMES)
    .optional()
    .describe("The colour of the app's icon, and of buttons and switches on its pages."),
  author: z.string().optional().describe('Who made the app.'),
  license: z.string().optional().describe('Such as "MIT".'),
  tags: z.array(z.string()).default([]).describe('Words that describe the app.'),
  minOfftabVersion: semverSchema.optional().describe('The oldest Offtab the app works with.'),

  ui: uiSchema.optional().describe("The app's pages."),
  backend: backendSchema.optional().describe('A program that runs in the background.'),
  permissions: permissionsSchema.prefault({}).describe('What the app needs to use.'),
  setup: setupSchema.optional().describe('Shell commands that run in the app folder.'),

  iconPath: appPathSchema.optional().describe("An image for the app's icon."),
  highlights: z.array(z.string()).default([]).describe('Short lines about what the app does.'),
  screenshots: z.array(appPathSchema).default([]).describe('Images of the app.'),
  screenshotsDark: z.array(appPathSchema).default([]).describe('The same, in the dark theme.'),
  heroImage: appPathSchema.optional().describe('A large image of the app.'),
  heroImageDark: appPathSchema.optional().describe('The same, in the dark theme.'),
});

export type Manifest = z.infer<typeof manifestSchema>;
