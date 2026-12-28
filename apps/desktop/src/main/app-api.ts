import type { FindAppFolder } from './app-ui-files';
import type { BackendConnection } from './backend-process';
import { sendToBackend } from './backend-proxy';

const NOT_FOUND = 404;
const UNAVAILABLE = 503;
/** `/{name}/api/{path}`. The backend gets everything after the name. */
const API_PATH = /^\/([^/]+)(\/api\/.*)$/;

export interface AppApiDeps {
  readonly findAppFolder: FindAppFolder;
  readonly connectionTo: (name: string) => Promise<BackendConnection | undefined>;
}

const errorResponse = (status: number, code: string, message: string): Response =>
  Response.json({ code, message }, { status });

/** Answers `offtab://apps/{name}/api/{path}` from the app's backend. `undefined` for other URLs. */
export const answerApiRequest = async (
  request: Request,
  { findAppFolder, connectionTo }: AppApiDeps,
): Promise<Response | undefined> => {
  const { pathname, search } = new URL(request.url);
  const [, name, path] = API_PATH.exec(pathname) ?? [];
  if (name === undefined || path === undefined) return undefined;
  if (findAppFolder(name) === undefined) {
    return errorResponse(NOT_FOUND, 'APP_UNAVAILABLE', "That app isn't on.");
  }

  const message = `The backend isn't running. See ~/.offtab/logs/apps/${name}.log.`;
  const connection = await connectionTo(name);
  if (!connection) return errorResponse(UNAVAILABLE, 'BACKEND_UNAVAILABLE', message);
  try {
    return await sendToBackend(request, path + search, connection);
  } catch {
    // It stopped, or dropped the request. Its log says why.
    return errorResponse(UNAVAILABLE, 'BACKEND_UNAVAILABLE', message);
  }
};
