import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import type { AppCallServer } from './app-call-server';
import { appEnvironment } from './app-data';
import type { AppLog, OpenAppLog } from './app-log';
import type { AppPython } from './app-python';
import { backendCommand } from './backend-command';
import type { BackendConfig } from './backend-command';
import type { BackendKeeper } from './backend-keeper';
import type { ClientFiles } from './client-files';
import type { NodeSetting } from './node-setting';
import { stopTree, TREE_OPTIONS } from './process-tree';
import type { Sandbox } from './sandbox';

const STOP_GRACE_MS = 5000;
const LAST_OUTPUT_MS = 1000;
export const LOG_LABEL = 'backend';

export interface BackendApp {
  readonly name: string;
  /** The app's folder. */
  readonly path: string;
  readonly config: BackendConfig;
}

/** What Offtab needs to send a backend a request. */
export interface BackendConnection {
  readonly port: number;
  /** Signs requests, so the backend can tell they're from Offtab. New each time it starts. */
  readonly secret: string;
}

export interface BackendDeps {
  readonly findPython: (app: BackendApp, signal: AbortSignal) => Promise<AppPython>;
  readonly openLog: OpenAppLog;
  readonly logFileOf: (appName: string) => string;
  /** Holds a folder for each app's data. */
  readonly dataRoot: string;
  /** Read each time a backend starts. */
  readonly nodeSetting: Pick<NodeSetting, 'getNode' | 'getProgramPath'>;
  readonly clients: ClientFiles;
  readonly keeper: BackendKeeper;
  readonly sandbox: Pick<Sandbox, 'wrap'>;
  /** Lets a backend call Offtab. */
  readonly callServer: Pick<AppCallServer, 'admit'>;
}

export interface BackendProcess {
  /** Aborted when the process has ended, or couldn't start. */
  readonly ended: AbortSignal;
  /** Resolves once the process and everything it started have gone. */
  readonly stop: () => Promise<void>;
}

/** What every backend is told. Makes the app's data folder. */
const environmentFor = async (
  { name }: BackendApp,
  { port, secret }: BackendConnection,
  { dataRoot, nodeSetting }: BackendDeps,
): Promise<Readonly<Record<string, string>>> => ({
  ...(await appEnvironment(name, dataRoot)),
  PATH: await nodeSetting.getProgramPath(),
  PORT: String(port),
  OFFTAB_SECRET: secret,
});

/** Aborted when the process ends or can't start, which the log says. */
const watchForEnd = (child: ChildProcess, log: AppLog): AbortSignal => {
  const ended = new AbortController();
  child.once('error', (error) => {
    log.note(LOG_LABEL, `couldn't start (${error.message})`);
    ended.abort();
  });
  child.once('exit', (code, signal) => {
    log.note(LOG_LABEL, `stopped (${signal ?? `exit code ${String(code)}`})`);
    ended.abort();
  });
  return ended.signal;
};

/** Starts a backend's process. `stopping` gives up while it's still being prepared. */
export const startBackendProcess = async (
  app: BackendApp,
  connection: BackendConnection,
  log: AppLog,
  deps: BackendDeps,
  stopping: AbortSignal,
): Promise<BackendProcess> => {
  const findPython = () => deps.findPython(app, stopping);
  const { clients, nodeSetting } = deps;
  const node = await nodeSetting.getNode();
  const command = await backendCommand(app.config, app.path, { node, findPython, clients });
  const { program, args } = await deps.sandbox.wrap(command);
  const appEnv = await environmentFor(app, connection, deps);
  stopping.throwIfAborted();

  const access = deps.callServer.admit(app.name);
  const child = spawn(program, args, {
    ...TREE_OPTIONS,
    cwd: app.path,
    env: { ...process.env, ...appEnv, ...access.env, ...command.env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const unwatch = child.pid === undefined ? undefined : deps.keeper.watch(child.pid);
  const outputs = [child.stdout, child.stderr];
  for (const output of outputs) output.on('data', log.write);

  const ended = watchForEnd(child, log);
  const closed = new Promise((resolve) => child.once('close', resolve));

  return {
    ended,
    stop: async () => {
      await stopTree(child, STOP_GRACE_MS);
      unwatch?.();
      access.revoke();
      // The last output, such as why it crashed, can arrive after it has exited.
      await Promise.race([closed, sleep(LAST_OUTPUT_MS, undefined, { ref: false })]);
      for (const output of outputs) output.destroy();
    },
  };
};
