import type { UpdateStatus } from '../shared/update-status';
import type { Logger } from './logger';

/** Four hours. */
export const CHECK_INTERVAL_MS = 14_400_000;
/** The window asks for the status every second. Installing a `.deb` or `.rpm` then freezes it. */
export const SHOW_STATUS_MS = 1500;

/** Where updates come from. */
export interface UpdateSource {
  /** The newest version, or `null` when this is it. */
  readonly findNewer: () => Promise<string | null>;
  /** Whether this Offtab can replace itself. */
  readonly canInstall: () => Promise<boolean>;
  /** Downloads the version that `findNewer` found. */
  readonly download: () => Promise<void>;
  /** Installs the download and quits, then the new version opens. Throws if it couldn't. */
  readonly install: () => Promise<void>;
}

export interface Updater {
  readonly getStatus: () => UpdateStatus;
  /** Calls `listener` each time the status changes. */
  readonly onChange: (listener: (status: UpdateStatus) => void) => void;
  /** Looks for a newer version and downloads it, if it can be installed. Never throws: the status says if it failed. */
  readonly check: () => Promise<void>;
  /** Stops apps, installs the update and opens it. Does nothing until one is ready. Never throws. */
  readonly install: () => Promise<void>;
  /** Checks now, then every few hours. */
  readonly keepChecking: () => void;
}

interface UpdaterDeps {
  /** `undefined` when this Offtab can't update itself. */
  readonly source: UpdateSource | undefined;
  readonly stopApps: () => Promise<void>;
  /** Opens this version again. */
  readonly restartAfterFailure: () => Promise<void>;
  readonly logger: Logger;
}

/** A downloaded update stays as it is: checking again could replace the file while it installs. */
const canCheck = ({ state }: UpdateStatus): boolean =>
  state === 'idle' || state === 'available' || state === 'failed';

const findAndDownload = async (
  { findNewer, canInstall, download }: UpdateSource,
  setStatus: (status: UpdateStatus) => void,
): Promise<void> => {
  setStatus({ state: 'checking' });
  const version = await findNewer();
  if (version === null) {
    setStatus({ state: 'idle', checkedAt: Date.now() });
    return;
  }
  if (!(await canInstall())) {
    setStatus({ state: 'available', version });
    return;
  }
  setStatus({ state: 'downloading', version });
  await download();
  setStatus({ state: 'ready', version });
};

const showStatus = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, SHOW_STATUS_MS);
  });

const createStatus = (initial: UpdateStatus, logger: Logger) => {
  const listeners: ((status: UpdateStatus) => void)[] = [];
  let status = initial;
  return {
    get: () => status,
    set: (next: UpdateStatus): void => {
      status = next;
      for (const listener of listeners) listener(next);
      logger.info('Update status', next);
    },
    onChange: (listener: (status: UpdateStatus) => void): void => {
      listeners.push(listener);
    },
  };
};

export const createUpdater = (deps: UpdaterDeps): Updater => {
  const { source, logger } = deps;
  const status = createStatus(
    source ? { state: 'idle', checkedAt: null } : { state: 'off' },
    logger,
  );

  const check = async (): Promise<void> => {
    if (!source || !canCheck(status.get())) return;
    try {
      await findAndDownload(source, status.set);
    } catch (error) {
      logger.warn("Offtab couldn't get an update", error);
      status.set({ state: 'failed' });
    }
  };

  const install = async (): Promise<void> => {
    const current = status.get();
    if (!source || current.state !== 'ready') return;
    status.set({ state: 'installing', version: current.version });
    try {
      await Promise.all([deps.stopApps(), showStatus()]);
      await source.install();
    } catch (error) {
      logger.error("Offtab couldn't install an update", error);
      await deps.restartAfterFailure();
    }
  };

  return {
    getStatus: status.get,
    onChange: status.onChange,
    check,
    install,
    keepChecking: () => {
      void check();
      setInterval(() => void check(), CHECK_INTERVAL_MS);
    },
  };
};
