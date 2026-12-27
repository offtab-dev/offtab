const REDACTED = '[redacted]';
const MAX_DEPTH = 6;

/** Field names whose values are never written to the log. */
const SECRET_FIELD =
  /token|secret|password|passphrase|authorization|cookie|credential|api[-_]?key|private[-_]?key|hmac/i;

// cspell:ignore pousr
/** Secrets that can turn up inside ordinary strings, such as a URL or an error message. */
const SECRET_IN_TEXT = [
  /\bBearer\s+[\w.~+/-]+=*/gi,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
];

const redactText = (text: string): string =>
  SECRET_IN_TEXT.reduce((result, pattern) => result.replace(pattern, REDACTED), text);

const codeOf = (error: Error): { readonly code?: string } => {
  if ('code' in error && typeof error.code === 'string') return { code: error.code };
  return {};
};

const redactError = (error: Error, seen: WeakSet<object>, depth: number) => ({
  name: error.name,
  message: redactText(error.message),
  ...codeOf(error),
  ...(error.stack ? { stack: redactText(error.stack) } : {}),
  ...(error.cause === undefined ? {} : { cause: redactValue(error.cause, seen, depth + 1) }),
});

/** A copy of `value` that is safe to log: secret fields and token-like strings are replaced. */
const redactValue = (value: unknown, seen: WeakSet<object>, depth: number): unknown => {
  if (typeof value === 'string') return redactText(value);
  if (typeof value !== 'object' || value === null) return value;
  if (seen.has(value)) return '[circular]';
  if (depth > MAX_DEPTH) return '[too deep]';
  seen.add(value);

  if (value instanceof Error) return redactError(value, seen, depth);
  if (Array.isArray(value)) return value.map((item) => redactValue(item, seen, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      SECRET_FIELD.test(key) ? REDACTED : redactValue(item, seen, depth + 1),
    ]),
  );
};

export const redact = (value: unknown): unknown => redactValue(value, new WeakSet(), 0);

export interface LogEntryInput {
  readonly date: Date;
  readonly level: string;
  readonly scope?: string | undefined;
  readonly data: readonly unknown[];
}

/** The arguments after the message. A single object is easier to read as `details`. */
const describeExtra = (extra: readonly unknown[]) => {
  if (extra.length === 0) return {};
  const [first, ...others] = extra;
  const isObject = typeof first === 'object' && first !== null;
  if (isObject && others.length === 0) return { details: first };
  return { data: extra };
};

/**
 * One JSON line. The first string argument becomes `message`; an object after it becomes
 * `details`, and anything else goes in `data`.
 */
export const formatLogEntry = ({ date, level, scope, data }: LogEntryInput): string => {
  const [first, ...rest] = data.map(redact);
  const hasMessage = typeof first === 'string';
  const extra = hasMessage ? rest : [first, ...rest];

  return JSON.stringify({
    time: date.toISOString(),
    level,
    ...(scope ? { scope } : {}),
    ...(hasMessage ? { message: first } : {}),
    ...describeExtra(extra),
  });
};

/** `main.log` → `main.1.log`, and so on: the names a log file moves through as it rotates. */
export const archivedLogName = (file: string, index: number): string =>
  file.replace(/(\.log)?$/, `.${String(index)}.log`);
