import { randomBytes } from 'node:crypto';
import { APP_CALL_VERSION, appCallSchema } from './app-call-protocol';
import type { AppCallReply } from './app-call-protocol';
import { DATA_DIR } from './data-folder';
import type { IpcDispatcher } from './ipc-dispatcher';
import { createLineServer, listenOn, socketPathIn } from './line-server';
import type { Logger } from './logger';

const TOKEN_BYTES = 32;

type Dispatcher = Pick<IpcDispatcher, 'dispatch'>;

export interface AppCallAccess {
  /** For the process's environment: where to call, and the token that says which app it is. */
  readonly env: Readonly<Record<string, string>>;
  /** Refuses the token from now on. Call when the process has ended. */
  readonly revoke: () => void;
}

/** Takes calls from apps' own processes, such as backends. No network port is opened. */
export interface AppCallServer {
  readonly admit: (appName: string) => AppCallAccess;
  /** Calls made before this wait for it. */
  readonly serve: (dispatcher: Dispatcher) => void;
  readonly close: () => void;
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const failure = (id: number | null, code: string, message: string): AppCallReply => ({
  id,
  error: { code, message },
});

/** `appNames` is by token. */
const answerCall = async (
  line: string,
  appNames: ReadonlyMap<string, string>,
  ready: Promise<Dispatcher>,
  logger: Logger,
): Promise<AppCallReply> => {
  const call = appCallSchema.safeParse(parseJson(line));
  if (!call.success) return failure(null, 'INVALID_MESSAGE', "That call isn't valid.");
  const { version, id, token, method, params } = call.data;
  if (version !== APP_CALL_VERSION) {
    return failure(id, 'UNSUPPORTED_VERSION', `Use version ${String(APP_CALL_VERSION)}.`);
  }
  const name = appNames.get(token);
  if (name === undefined) {
    logger.warn('Refused a call with the wrong token');
    return failure(id, 'WRONG_TOKEN', "Offtab doesn't know this token.");
  }
  const dispatcher = await ready;
  const result = await dispatcher.dispatch({ kind: 'app', name }, method, params);
  return result.ok ? { id, result: result.value ?? null } : { id, error: result.error };
};

export const startAppCallServer = async (
  logger: Logger,
  folder: string = DATA_DIR,
): Promise<AppCallServer> => {
  const path = socketPathIn(folder);
  const appNames = new Map<string, string>();
  let serve: AppCallServer['serve'] = () => undefined;
  const ready = new Promise<Dispatcher>((resolve) => {
    serve = resolve;
  });
  const server = createLineServer(async (line) =>
    JSON.stringify(await answerCall(line, appNames, ready, logger)),
  );
  try {
    await listenOn(server, path);
  } catch (error) {
    // Apps still work, apart from these calls.
    logger.error("Backends can't call Offtab", error);
  }

  return {
    admit: (appName) => {
      const token = randomBytes(TOKEN_BYTES).toString('hex');
      appNames.set(token, appName);
      return {
        env: { OFFTAB_SOCKET: path, OFFTAB_TOKEN: token },
        revoke: () => appNames.delete(token),
      };
    },
    serve,
    close: () => {
      server.close();
    },
  };
};
