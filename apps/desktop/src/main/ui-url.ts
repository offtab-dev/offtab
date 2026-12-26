import { resolve, sep } from 'node:path';

export const SCHEME = 'offtab';
/** Apps' files are at `offtab://apps/{name}/ui/{path}`, and their backends at `/{name}/api/`. */
export const APPS_HOST = 'apps';
export const UI_ENTRY_URL = `${SCHEME}://ui/index.html`;

/**
 * Scheme and host, for example `offtab://ui`. Use this instead of `URL.origin`, which is
 * `"null"` for custom schemes in Node.
 */
export const siteOf = (url: URL): string => {
  return `${url.protocol}//${url.host}`;
};

/** Returns the file to serve for a `offtab://ui/...` URL, or null if it's outside `uiRoot`. */
export const resolveUiFile = (uiRoot: string, requestUrl: string): string | null => {
  const url = new URL(requestUrl);
  if (siteOf(url) !== siteOf(new URL(UI_ENTRY_URL))) return null;

  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (pathname === '/') pathname = '/index.html';

  const root = resolve(uiRoot);
  const file = resolve(root, `.${pathname}`);
  return file.startsWith(root + sep) ? file : null;
};
