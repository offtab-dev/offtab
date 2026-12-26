import { readFile } from 'node:fs/promises';
import { protocol } from 'electron';
import { answerApiRequest } from './app-api';
import type { AppApiDeps } from './app-api';
import { resolveAppUiFile } from './app-ui-files';
import { createBundledReactCheck } from './bundled-react';
import { PRODUCTION_CSP } from './content-security-policy';
import type { Logger } from './logger';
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
  onRead?: (file: string, content: Buffer) => void,
): Promise<Response> => {
  if (!file) return errorResponse(NOT_FOUND, headers);
  try {
    const body = await readFile(file);
    onRead?.(file, body);
    return new Response(body, {
      headers: { ...SECURITY_HEADERS, ...headers, 'Content-Type': mimeTypeOf(file) },
    });
  } catch {
    return errorResponse(NOT_FOUND, headers);
  }
};

/** Lets Offtab's page read a backend's answer, whatever the backend says about that. */
const apiResponse = (answer: Response, pageOrigin: string): Response => {
  const headers = {
    ...SECURITY_HEADERS,
    'Access-Control-Allow-Origin': pageOrigin,
    'Access-Control-Expose-Headers': '*',
  };
  for (const [name, value] of Object.entries(headers)) answer.headers.set(name, value);
  return answer;
};

interface ProtocolOptions extends AppApiDeps {
  /** The folder with Offtab's own UI. */
  readonly uiRoot: string;
  /** The origin of Offtab's page, the only one that may load apps' files and use their backends. */
  readonly pageOrigin: string;
  readonly logger: Logger;
}

/**
 * Serves Offtab's own UI, and enabled apps' `ui` folders and backends. Must run after the app is
 * ready.
 */
export const handleOfftabProtocol = (options: ProtocolOptions): void => {
  const { uiRoot, pageOrigin, findAppFolder, logger } = options;
  const checkForReact = createBundledReactCheck(logger);
  // An app's files can change at any time, so they're never cached.
  const appHeaders = { 'Access-Control-Allow-Origin': pageOrigin, 'Cache-Control': 'no-store' };

  protocol.handle(SCHEME, async (request) => {
    const url = new URL(request.url);
    const answer = url.host === APPS_HOST ? await answerApiRequest(request, options) : undefined;
    if (answer) return apiResponse(answer, pageOrigin);
    if (request.method !== 'GET') return errorResponse(METHOD_NOT_ALLOWED);

    if (url.host !== APPS_HOST) return fileResponse(resolveUiFile(uiRoot, request.url));
    const [, appName = ''] = url.pathname.split('/');
    const file = await resolveAppUiFile(url, findAppFolder);
    return fileResponse(file, appHeaders, (path, content) => {
      checkForReact(appName, path, content);
    });
  });
};
