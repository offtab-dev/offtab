import { manifestSchema } from '@offtab/manifest/manifest-schema';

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
  if (!manifestSchema.shape.name.safeParse(name).success) return 'That name is too long.';
  return undefined;
};
