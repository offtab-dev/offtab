import { realpath } from 'node:fs/promises';
import { dirname, join, sep } from 'node:path';

/** Refuses a file that the app may not build into its pages. */
export type CheckPath = (path: string) => Promise<void>;

const withParents = (folder: string): readonly string[] => {
  const parent = dirname(folder);
  return parent === folder ? [folder] : [folder, ...withParents(parent)];
};

/**
 * Lets a build read the app's folder, and the `node_modules` folders where Node looks for its
 * packages. Without this, an app could copy a private file into its page, even through a link.
 */
export const createPathCheck = async (folder: string): Promise<CheckPath> => {
  const root = await realpath(folder);
  const allowed = [root, ...withParents(root).map((parent) => join(parent, 'node_modules'))];

  return async (path) => {
    const real = await realpath(path);
    if (allowed.some((each) => real.startsWith(each + sep))) return;
    throw new Error(`${path} is outside the app's folder, so Offtab won't use it.`);
  };
};
