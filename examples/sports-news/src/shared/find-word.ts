const ACCENTS = /\p{M}/gu;
const NOT_IN_WORDS = /[^\p{L}\p{N}]+/gu;

/**
 * The text's words in small letters without accents, with one space around each. So `Mbappé's` is
 * ` mbappe s `, and looking for ` real ` doesn't find `really`.
 */
const simplify = (text: string): string => {
  const plain = text.normalize('NFD').replace(ACCENTS, '').toLowerCase();
  return ` ${plain.replace(NOT_IN_WORDS, ' ').trim()} `;
};

/** Whether there's anything to look for, such as a letter. */
export const isSearchable = (word: string): boolean => simplify(word).trim() !== '';

/** Whether two words find the same stories, such as `Mbappé` and `mbappe`. */
export const isSameWord = (first: string, second: string): boolean =>
  simplify(first) === simplify(second);

/** The first of `words` that's in any of `texts`. A word can be a phrase. */
export const findWord = (
  texts: readonly string[],
  words: readonly string[],
): string | undefined => {
  const simplified = texts.map(simplify);
  return words
    .filter(isSearchable)
    .find((word) => simplified.some((text) => text.includes(simplify(word))));
};
