import { z } from 'zod';

/** A colon would allow Windows drives and alternate data streams; backslashes only work on Windows. */
const UNSAFE_CHARACTERS = /[\\:\0]/;

/** Checks the text only. Code that opens the file must also check where symlinks lead. */
const isInsideAppFolder = (path: string): boolean =>
  !path.startsWith('/') && !UNSAFE_CHARACTERS.test(path) && !path.split('/').includes('..');

/** A path from the app's folder, with forward slashes on every OS. */
export const appPathSchema = z
  .string()
  .min(1, 'must not be empty')
  .refine(
    isInsideAppFolder,
    'must be a relative path inside the app folder, with forward slashes and no ".."',
  );

/** A file Offtab's page can load. Only the app's `ui` folder is served. */
export const uiPathSchema = appPathSchema.regex(/^(?:\.\/)?ui\//, 'must be inside the "ui" folder');
