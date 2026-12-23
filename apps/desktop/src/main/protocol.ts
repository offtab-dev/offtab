import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { protocol } from 'electron';
import { PRODUCTION_CSP } from './content-security-policy';
import { resolveUiFile, SCHEME } from './ui-url';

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

/** Must run before the app is ready. */
export const registerSchemePrivileges = (): void => {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
};

const NOT_FOUND = 404;
const METHOD_NOT_ALLOWED = 405;

const errorResponse = (status: number): Response => {
  return new Response(null, { status, headers: SECURITY_HEADERS });
};

/** Serves Offtab's own UI from `uiRoot`. Must run after the app is ready. */
export const handleUiProtocol = (uiRoot: string): void => {
  protocol.handle(SCHEME, async (request) => {
    if (request.method !== 'GET') return errorResponse(METHOD_NOT_ALLOWED);

    const file = resolveUiFile(uiRoot, request.url);
    if (!file) return errorResponse(NOT_FOUND);

    try {
      const body = await readFile(file);
      const contentType = MIME_TYPES[extname(file)] ?? 'application/octet-stream';
      return new Response(body, { headers: { ...SECURITY_HEADERS, 'Content-Type': contentType } });
    } catch {
      return errorResponse(NOT_FOUND);
    }
  });
};
