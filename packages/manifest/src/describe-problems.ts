import type { z } from 'zod';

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
export const describeIssue: z.core.$ZodErrorMap = (issue) => {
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

/** `whole` names what was checked, for a problem that isn't in one field. */
export const formatIssue = (issue: z.core.$ZodIssue, whole: string): string =>
  `${formatPath(issue.path) || whole}: ${issue.message}`;
