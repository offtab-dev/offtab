import { readFile } from 'node:fs/promises';
import { protocol } from 'electron';
import { resolveAppUiFile } from './app-ui-files';
import type { FindAppFolder } from './app-ui-files';
import { PRODUCTION_CSP } from './content-security-policy';
import { mimeTypeOf } from './mime-types';
import { APPS_HOST, resolveUiFile, SCHEME } from './ui-url';

const SECURITY_HEADERS = {
  'Content-Security-Policy': PRODUCTION_CSP,
  'X-Content-Type-Options': 'nosniff',
} as const;

/** Must run before the app is ready. */
export const registerSchemePrivileges = (): void => {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: SCHEME,
      // Offtab's page and its apps' files have different origins, so loading them needs CORS.
      privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
    },
  ]);
};

const NOT_FOUND = 404;
const METHOD_NOT_ALLOWED = 405;

type HeaderValues = Readonly<Record<string, string>>;

const errorResponse = (status: number, headers: HeaderValues = {}): Response =>
  new Response(null, { status, headers: { ...SECURITY_HEADERS, ...headers } });

const fileResponse = async (
  file: string | null | undefined,
  headers: HeaderValues = {},
): Promise<Response> => {
  if (!file) return errorResponse(NOT_FOUND, headers);
  try {
    const body = await readFile(file);
    return new Response(body, {
      headers: { ...SECURITY_HEADERS, ...headers, 'Content-Type': mimeTypeOf(file) },
    });
  } catch {
    return errorResponse(NOT_FOUND, headers);
  }
};

interface ProtocolOptions {
  /** The folder with Offtab's own UI. */
  readonly uiRoot: string;
  /** The origin of Offtab's page, the only one that may load apps' files. */
  readonly pageOrigin: string;
  readonly findAppFolder: FindAppFolder;
}

/** Serves Offtab's own UI and enabled apps' `ui` folders. Must run after the app is ready. */
export const handleOfftabProtocol = (options: ProtocolOptions): void => {
  const { uiRoot, pageOrigin, findAppFolder } = options;
  // An app's files can change at any time, so they're never cached.
  const appHeaders = { 'Access-Control-Allow-Origin': pageOrigin, 'Cache-Control': 'no-store' };

  protocol.handle(SCHEME, async (request) => {
    if (request.method !== 'GET') return errorResponse(METHOD_NOT_ALLOWED);

    const url = new URL(request.url);
    if (url.host !== APPS_HOST) return fileResponse(resolveUiFile(uiRoot, request.url));
    return fileResponse(await resolveAppUiFile(url, findAppFolder), appHeaders);
  });
};
