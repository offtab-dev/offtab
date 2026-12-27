import { renameSync, writeFileSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import type { z } from 'zod';
import { OfftabError } from '../shared/errors';

export type JsonObject = Readonly<Record<string, unknown>>;

/** The file's text, or `undefined` if there's no file. */
export const readIfExists = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
};

const parseObject = (text: string): JsonObject | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);
    return isObject ? (value as JsonObject) : undefined;
  } catch {
    return undefined;
  }
};

/** `{}` if there's no file. Refuses a damaged one, because starting again would lose what's in it. */
export const readJsonObject = async (file: string): Promise<JsonObject> => {
  const text = await readIfExists(file);
  if (text === undefined) return {};
  const value = parseObject(text);
  if (value) return value;
  throw new OfftabError('DATA_CORRUPT', `${file} isn't a JSON object. Fix or delete it.`);
};

/** Reads and validates a JSON file. A missing, unreadable or invalid file gives `fallback`. */
export const readJsonFile = async <T>(
  file: string,
  schema: z.ZodType<T>,
  fallback: T,
): Promise<T> => {
  try {
    const parsed = schema.safeParse(JSON.parse(await readFile(file, 'utf8')));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
};

const JSON_INDENT = 2;

const serialise = (value: unknown): string => `${JSON.stringify(value, null, JSON_INDENT)}\n`;

/** Writes JSON atomically: a crash mid-write leaves the old file intact. */
export const writeJsonFile = async (file: string, value: unknown): Promise<void> => {
  const temporary = `${file}.${String(process.pid)}.tmp`;
  await writeFile(temporary, serialise(value), { mode: 0o600 });
  await rename(temporary, file);
};

/** Synchronous `writeJsonFile`, for the last write before Offtab exits. */
export const writeJsonFileSync = (file: string, value: unknown): void => {
  const temporary = `${file}.${String(process.pid)}.tmp`;
  writeFileSync(temporary, serialise(value), { mode: 0o600 });
  renameSync(temporary, file);
};
