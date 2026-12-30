/** The longest `name` that `app.json` can have. Its schema is too big to load in the window for this. */
const MAX_LENGTH = 64;

/** The app's name in `app.json`, from what the user typed. Gives `rain-check` for "Rain check". */
export const toAppName = (typed: string): string =>
  typed
    .normalize('NFD')
    // The accents, which are now apart from their letters.
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

/** Why `toAppName` gave a name that an app can't have. */
export const findNameProblem = (name: string): string | undefined => {
  if (!/^[a-z]/.test(name)) return 'Start the name with a letter from A to Z.';
  if (name.length > MAX_LENGTH) return 'That name is too long.';
  return undefined;
};
