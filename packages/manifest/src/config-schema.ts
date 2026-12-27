import { z } from 'zod';
import { describeIssue, formatIssue } from './describe-problems.ts';

type JsonObject = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Throws if the schema uses something that can't be checked. A config is always an object. */
const toZod = (schema: JsonObject): z.ZodType => z.fromJSONSchema({ ...schema, type: 'object' });

/** Why a `configSchema` can't be used, if it can't. */
export const findSchemaProblem = (schema: JsonObject): string | undefined => {
  try {
    toZod(schema);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

/** Each problem names the field and says what it needs. Never includes the values. */
export const findConfigProblems = (schema: JsonObject, config: JsonObject): readonly string[] => {
  const result = toZod(schema).safeParse(config, { error: describeIssue });
  return result.success ? [] : result.error.issues.map((issue) => formatIssue(issue, 'config'));
};

/**
 * Fills in each missing field that has a `default`. It doesn't check anything, so it also works for
 * a config that isn't complete yet, or that an older version of the app saved.
 */
export const addConfigDefaults = (schema: JsonObject, config: JsonObject): JsonObject => {
  if (!isObject(schema.properties)) return config;
  const filled = new Map(Object.entries(config));
  for (const [key, property] of Object.entries(schema.properties)) {
    if (!isObject(property)) continue;
    const value = filled.has(key) ? filled.get(key) : property.default;
    if (value === undefined) continue;
    filled.set(key, isObject(value) ? addConfigDefaults(property, value) : value);
  }
  return Object.fromEntries(filled);
};
