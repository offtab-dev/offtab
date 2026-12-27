import { realpath } from 'node:fs/promises';
import { join, sep } from 'node:path';

/** `/{name}/ui/{path}`, or `/{name}/ui@{revision}/{path}`, which is the same file. */
const APP_FILE_PATH = /^\/([^/]+)\/ui(?:@[^/]+)?\/(.+)$/;

/** The path of an enabled app's folder. */
export type FindAppFolder = (name: string) => string | undefined;

const isInside = (folder: string, path: string): boolean => path.startsWith(folder + sep);

/**
 * The file to serve for `offtab://apps/{name}/ui/{path}`. Gives undefined if it doesn't exist or
 * is outside the app's `ui` folder, even through a symlink.
 */
export const resolveAppUiFile = async (
  url: URL,
  findAppFolder: FindAppFolder,
): Promise<string | undefined> => {
  const [, name, encodedPath] = APP_FILE_PATH.exec(url.pathname) ?? [];
  const folder = name === undefined ? undefined : findAppFolder(name);
  if (folder === undefined || encodedPath === undefined) return undefined;

  try {
    const appFolder = await realpath(folder);
    const uiFolder = await realpath(join(appFolder, 'ui'));
    const file = await realpath(join(uiFolder, decodeURIComponent(encodedPath)));
    if (!isInside(appFolder, uiFolder) || !isInside(uiFolder, file)) return undefined;
    return file;
  } catch {
    return undefined; // Missing, or badly encoded.
  }
};
