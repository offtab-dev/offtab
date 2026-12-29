/** Text without spaces or quotes, except inside `[]`, such as `before:content-['x']`. */
const WITH_BRACKETS = /(?:[^\s"'`[\]]|\[(?:[^\s[\]]|\[[^\s[\]]*\])*\])+/g;
/** Text between spaces and quotes, such as `[&>svg]:size-4` in a list of strings. */
const BETWEEN_QUOTES = /[^\s"'`]+/g;
/** Words between any punctuation, such as `flex` in `{flex:`. */
const WORDS = /[^\s"'`<>(){}[\]=,;]+/g;

/**
 * Everything in some code that could be a Tailwind class. Most of it isn't one: Tailwind ignores
 * what it doesn't know.
 */
export const findCandidates = (code: string): ReadonlySet<string> => {
  const words = (code.match(WORDS) ?? []).map((word) => word.replace(/:+$/, ''));
  const quoted = code.match(BETWEEN_QUOTES) ?? [];
  const bracketed = code.match(WITH_BRACKETS) ?? [];
  return new Set([...words, ...quoted, ...bracketed]);
};
