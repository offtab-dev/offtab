import type { z } from 'zod';
import { manifestSchema, type Manifest } from './manifest-schema.ts';

export type ManifestResult =
  | { readonly ok: true; readonly manifest: Manifest }
  | { readonly ok: false; readonly problems: readonly string[] };

const TYPE_NAMES: Readonly<Record<string, string>> = {
  string: 'text in quotes',
  number: 'a number',
  int: 'a whole number',
  boolean: 'true or false',
  array: 'a list',
  object: 'an object',
  record: 'an object',
};

const describeLimit = (origin: string, limit: number | bigint): string =>
  origin === 'string' ? `${String(limit)} characters` : String(limit);

/** Plain wording for problems whose schema has no message of its own. */
const describeIssue: z.core.$ZodErrorMap = (issue) => {
  if (issue.code === 'invalid_type') {
    if (issue.input === undefined) return 'is required';
    return `must be ${TYPE_NAMES[issue.expected] ?? issue.expected}`;
  }
  if (issue.code === 'invalid_value') {
    return `must be one of: ${issue.values.map((value) => JSON.stringify(value)).join(', ')}`;
  }
  if (issue.code === 'too_big') {
    return `must be at most ${describeLimit(issue.origin, issue.maximum)}`;
  }
  if (issue.code === 'too_small') {
    const comparison = issue.inclusive === false ? 'more than' : 'at least';
    return `must be ${comparison} ${describeLimit(issue.origin, issue.minimum)}`;
  }
  return undefined;
};

/** Writes a path the way it looks in code: `ui.pages[0].route`. */
const formatPath = (path: readonly PropertyKey[]): string =>
  path
    .map((key) => (typeof key === 'number' ? `[${String(key)}]` : `.${String(key)}`))
    .join('')
    .replace(/^\./, '');

const formatIssue = (issue: z.core.$ZodIssue): string =>
  `${formatPath(issue.path) || 'app.json'}: ${issue.message}`;

const parseJson = (text: string): { value: unknown } | { problem: string } => {
  try {
    return { value: JSON.parse(text) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { problem: `app.json: isn't valid JSON (${reason})` };
  }
};

/** Reads the text of an `app.json`. Each problem names the field and says what it needs. */
export const parseManifest = (text: string): ManifestResult => {
  const json = parseJson(text);
  if ('problem' in json) return { ok: false, problems: [json.problem] };

  const result = manifestSchema.safeParse(json.value, { error: describeIssue });
  if (!result.success) return { ok: false, problems: result.error.issues.map(formatIssue) };
  return { ok: true, manifest: result.data };
};
