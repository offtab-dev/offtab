import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import type { BackendStatus } from '../shared/backend-status';
import type { AppLog } from './app-log';
import { waitUntilHealthy } from './backend-health';
import { adviseOnFailure } from './backend-advice';
import { backendTypeOf } from './backend-command';
import { findPort } from './backend-port';
import { LOG_LABEL, startBackendProcess } from './backend-process';
import type { BackendApp, BackendConnection, BackendDeps } from './backend-process';
import { describeNode } from './computer-node';

const SECRET_BYTES = 32;
const START_TIMEOUT_MS = 30_000;
const MS_PER_SECOND = 1000;
const RETRY_GROWTH = 2;
const MAX_RETRY_SECONDS = 300;
/** A backend that was ready for this long was working, so the next retry is quick again. */
const STABLE_MS = 60_000;

export interface Backend {
  /** `undefined` while it isn't ready for requests. */
  readonly getConnection: () => BackendConnection | undefined;
  readonly getStatus: () => BackendStatus;
  /** Resolves the first time it's ready, fails or is stopped. */
  readonly started: Promise<void>;
  /** Stops it for good. Resolves once every process has gone. */
  readonly stop: () => Promise<void>;
}

/** How long to wait after this many failures in a row: 1 second, then 2, 4 and so on. */
export const retryDelaySeconds = (failures: number): number =>
  Math.min(RETRY_GROWTH ** (failures - 1), MAX_RETRY_SECONDS);

const waitFor = async (signal: AbortSignal): Promise<void> => {
  if (!signal.aborted) await once(signal, 'abort');
};

interface RunOptions {
  readonly app: BackendApp;
  readonly deps: BackendDeps;
  readonly log: AppLog;
  readonly stopping: AbortSignal;
  /** Called with `undefined` when it can't take requests any more, or didn't start. */
  readonly onConnection: (connection: BackendConnection | undefined) => void;
}

/** Runs a backend until it ends. Returns how long it was ready for requests. */
const runOnce = async ({ app, deps, log, stopping, onConnection }: RunOptions): Promise<number> => {
  const { port: wantedPort, healthCheck } = app.config;
  const port = await findPort(wantedPort);
  const connection = { port, secret: randomBytes(SECRET_BYTES).toString('hex') };
  const { ended, stop } = await startBackendProcess(app, connection, log, deps, stopping);
  const done = AbortSignal.any([stopping, ended]);
  try {
    const deadline = AbortSignal.any([done, AbortSignal.timeout(START_TIMEOUT_MS)]);
    if (!(await waitUntilHealthy(port, healthCheck, deadline))) {
      if (!done.aborted) log.note(LOG_LABEL, `${healthCheck} didn't answer in time`);
      return 0;
    }
    log.note(LOG_LABEL, `ready on port ${String(port)}`);
    onConnection(connection);
    const readyAt = Date.now();
    await waitFor(done);
    return Date.now() - readyAt;
  } finally {
    onConnection(undefined);
    await stop();
  }
};

const tryOnce = async (options: RunOptions): Promise<number> => {
  try {
    return await runOnce(options);
  } catch (error) {
    options.onConnection(undefined);
    if (!options.stopping.aborted) options.log.note(LOG_LABEL, String(error));
    return 0;
  }
};

const waitToRetry = async (failures: number, { log, stopping }: RunOptions): Promise<void> => {
  if (stopping.aborted) return;
  const seconds = retryDelaySeconds(failures);
  log.note(LOG_LABEL, `starting again in ${String(seconds)}s`);
  const delay = sleep(seconds * MS_PER_SECOND, undefined, { ref: false });
  await Promise.race([delay, waitFor(stopping)]);
};

/** Such as `starting server.js with Node 24.14.0 from nvm`. */
const describeStart = async ({ app: { config }, deps }: RunOptions): Promise<string> => {
  const text = `starting ${config.entryPoint}`;
  if (backendTypeOf(config) !== 'node') return text;
  return `${text} with ${describeNode(await deps.nodeSetting.getNode())}`;
};

const keepRunning = async (options: RunOptions): Promise<void> => {
  const { log, stopping } = options;
  let failures = 0;
  // Looking for a Node can take a while. Stopping mustn't wait for it.
  await Promise.race([options.deps.nodeSetting.getNode(), waitFor(stopping)]);
  while (!stopping.aborted) {
    const startLine = await describeStart(options);
    log.note(LOG_LABEL, startLine);
    const readyMs = await tryOnce(options);
    const advice = await adviseOnFailure(options.deps.logFileOf(options.app.name), startLine);
    if (advice !== undefined) log.note(LOG_LABEL, advice);
    failures = readyMs >= STABLE_MS ? 1 : failures + 1;
    await waitToRetry(failures, options);
  }
};

/**
 * Runs an app's backend until it's stopped, starting it again whenever it ends or fails.
 * `previous` resolves when the app's last backend has stopped.
 */
export const runBackend = (
  app: BackendApp,
  deps: BackendDeps,
  previous: Promise<void> = Promise.resolve(),
): Backend => {
  const controller = new AbortController();
  const stopping = controller.signal;
  let connection: BackendConnection | undefined;
  let hasFailed = false;
  const firstResult = new AbortController();
  const onConnection: RunOptions['onConnection'] = (current) => {
    connection = current;
    hasFailed ||= current === undefined;
    firstResult.abort();
  };
  const getStatus = (): BackendStatus => {
    if (stopping.aborted) return 'stopping';
    if (connection) return 'running';
    return hasFailed ? 'failing' : 'starting';
  };

  const run = async (): Promise<void> => {
    await previous;
    const log = deps.openLog(app.name);
    try {
      await keepRunning({ app, deps, log, stopping, onConnection });
    } finally {
      log.close();
    }
  };
  const finished = run();

  return {
    getConnection: () => connection,
    getStatus,
    started: waitFor(AbortSignal.any([stopping, firstResult.signal])),
    stop: async () => {
      controller.abort();
      await finished;
    },
  };
};
