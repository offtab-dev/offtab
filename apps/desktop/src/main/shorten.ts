/** Cuts text to `maxLength`, ending it with `…`. Never cuts a character, such as an emoji, in half. */
export const shorten = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  let start = '';
  for (const { segment } of new Intl.Segmenter().segment(text)) {
    if (start.length + segment.length >= maxLength) break;
    start += segment;
  }
  return `${start}…`;
};
