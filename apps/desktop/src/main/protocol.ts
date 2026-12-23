import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { protocol } from 'electron';
import { PRODUCTION_CSP } from './content-security-policy';

export const SCHEME = 'offtab';
export const UI_ENTRY_URL = `${SCHEME}://ui/index.html`;

const MIME_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': PRODUCTION_CSP,
  'X-Content-Type-Options': 'nosniff',
} as const;

/**
 * Scheme and host, for example `offtab://ui`. Use this instead of `URL.origin`, which is
 * `"null"` for custom schemes in Node.
 */
export const siteOf = (url: URL): string => {
  return `${url.protocol}//${url.host}`;
};

/** Must run before the app is ready. */
export const registerSchemePrivileges = (): void => {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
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

const errorResponse = (status: number): Response => {
  return new Response(null, { status, headers: SECURITY_HEADERS });
};

/** Serves Offtab's own UI from `uiRoot`. Must run after the app is ready. */
export const handleUiProtocol = (uiRoot: string): void => {
  protocol.handle(SCHEME, async (request) => {
    if (request.method !== 'GET') return errorResponse(405);

    const file = resolveUiFile(uiRoot, request.url);
    if (!file) return errorResponse(404);

    try {
      const body = await readFile(file);
      const contentType = MIME_TYPES[extname(file)] ?? 'application/octet-stream';
      return new Response(body, { headers: { ...SECURITY_HEADERS, 'Content-Type': contentType } });
    } catch {
      return errorResponse(404);
    }
  });
};
