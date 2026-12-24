import { z } from 'zod';
import { appPathSchema } from './app-path.ts';

const DEFAULT_TIMEOUT_SECONDS = 1800;
const DEFAULT_FAILURES_BEFORE_PAUSE = 5;
const CRON_FIELD_COUNT = 5;

const SCRIPT_PATTERN = /^(?<path>.+\.(?:js|mjs|cjs|py)):[A-Za-z_$][\w$]*$/;

const isScriptReference = (script: string): boolean => {
  const path = SCRIPT_PATTERN.exec(script)?.groups?.path;
  return path !== undefined && appPathSchema.safeParse(path).success;
};

const hasFiveFields = (expression: string): boolean =>
  expression.trim().split(/\s+/).length === CRON_FIELD_COUNT;

const isTimezone = (timezone: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

const hasExactlyOne = (first: unknown, second: unknown): boolean =>
  (first === undefined) !== (second === undefined);

/** Runs these checks beside the field checks, so every problem shows at once. */
const isObject = ({ value }: { value: unknown }): boolean =>
  typeof value === 'object' && value !== null;

const exactlyOneOf = (first: string, second: string) => ({
  oneOf: [{ required: [first] }, { required: [second] }],
});

export const jobSchema = z
  .looseObject({
    name: z.string().min(1, 'must not be empty').describe('Unique within the app.'),
    every: z.int().positive().optional().describe('Seconds between runs. Use this or `cron_expr`.'),
    cron_expr: z
      .string()
      .refine(hasFiveFields, 'must be a cron expression with 5 fields, such as "0 9 * * 1-5"')
      .optional()
      .describe('When to run, such as "0 9 * * 1-5". Use this or `every`.'),
    script: z
      .string()
      .refine(
        isScriptReference,
        'must be a .js, .mjs, .cjs or .py file inside the app folder and a function, such as "jobs/check.js:run"',
      )
      .optional()
      .describe('A file and function, such as "jobs/check.js:run". Use this or `command`.'),
    command: z
      .string()
      .min(1, 'must not be empty')
      .optional()
      .describe('A shell command. Use this or `script`.'),
    timezone: z
      .string()
      .refine(isTimezone, 'must be an IANA timezone, such as "Europe/London"')
      .optional()
      .describe("Defaults to the computer's timezone."),
    timeout: z
      .int()
      .positive()
      .default(DEFAULT_TIMEOUT_SECONDS)
      .describe('Seconds a run may take.'),
    enabled: z.boolean().default(true).describe('False adds the job paused.'),
    silent: z
      .boolean()
      .default(false)
      .describe('True notifies only on failure, or when the job calls notify().'),
    auto_pause_after_failures: z
      .int()
      .nonnegative()
      .default(DEFAULT_FAILURES_BEFORE_PAUSE)
      .describe('Failed runs in a row before the job pauses. 0 means never.'),
  })
  .refine((job) => hasExactlyOne(job.every, job.cron_expr), {
    error: 'needs exactly one of "every" and "cron_expr"',
    when: isObject,
  })
  .refine((job) => hasExactlyOne(job.script, job.command), {
    error: 'needs exactly one of "script" and "command"',
    when: isObject,
  })
  .meta({ allOf: [exactlyOneOf('every', 'cron_expr'), exactlyOneOf('script', 'command')] });
