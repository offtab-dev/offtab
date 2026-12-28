import { setTimeout as sleep } from 'node:timers/promises';
import type { BackendStatus } from '../shared/backend-status';
import { runBackend } from './backend';
import type { Backend } from './backend';
import type { BackendApp, BackendConnection, BackendDeps } from './backend-process';

/** Long enough for a normal start. A page shouldn't hang while Python installs packages. */
const MAX_WAIT_MS = 10_000;

interface Entry {
  readonly backend: Backend;
  /** Changes when the backend must start again. */
  readonly key: string;
  stopping?: Promise<void>;
}

/** The backends that are running, by app. */
export interface Backends {
  readonly names: () => readonly string[];
  /** Keeps an app's backend running. Starts it again if the app has changed. */
  readonly run: (app: BackendApp, version: string) => void;
  /** Resolves once the app has no backend left. */
  readonly stop: (name: string) => Promise<void>;
  /** Stops every backend, and never starts another. Call when Offtab quits. */
  readonly stopAll: () => Promise<void>;
  /** Waits for a backend that's starting. `undefined` if it isn't ready for requests after that. */
  readonly connectionTo: (name: string) => Promise<BackendConnection | undefined>;
  /** `undefined` when the app has no backend running, or trying to. */
  readonly statusOf: (name: string) => BackendStatus | undefined;
}

const waitForStart = async ({ started, getStatus }: Backend): Promise<void> => {
  if (getStatus() !== 'starting') return;
  await Promise.race([started, sleep(MAX_WAIT_MS, undefined, { ref: false })]);
};

export const createBackends = (deps: BackendDeps): Backends => {
  const entries = new Map<string, Entry>();
  let isClosed = false;

  const stopEntry = (entry: Entry): Promise<void> => (entry.stopping ??= entry.backend.stop());

  const stop = async (name: string): Promise<void> => {
    const entry = entries.get(name);
    if (!entry) return;
    await stopEntry(entry);
    if (entries.get(name) === entry) entries.delete(name);
  };

  return {
    names: () => [...entries.keys()],
    run: (app, version) => {
      if (isClosed) return;
      const key = JSON.stringify([version, app]);
      const old = entries.get(app.name);
      if (old?.key === key && !old.stopping) return;
      entries.set(app.name, { key, backend: runBackend(app, deps, old && stopEntry(old)) });
    },
    stop,
    stopAll: async () => {
      isClosed = true;
      await Promise.all([...entries.keys()].map(stop));
      deps.keeper.close();
    },
    connectionTo: async (name) => {
      const backend = entries.get(name)?.backend;
      if (!backend) return undefined;
      await waitForStart(backend);
      return backend.getConnection();
    },
    statusOf: (name) => entries.get(name)?.backend.getStatus(),
  };
};
