import { setTimeout as sleep } from 'node:timers/promises';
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
  /** Downloads the version that `findNewer` found. */
  readonly download: () => Promise<void>;
  /** Installs the download and quits, then the new version opens. Throws if it couldn't. */
  readonly install: () => Promise<void>;
}

export interface Updater {
  readonly getStatus: () => UpdateStatus;
  /** Looks for a newer version and downloads it. Never throws: the status says if it failed. */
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
const canCheck = ({ state }: UpdateStatus): boolean => state === 'idle' || state === 'failed';

const findAndDownload = async (
  { findNewer, download }: UpdateSource,
  setStatus: (status: UpdateStatus) => void,
): Promise<void> => {
  setStatus({ state: 'checking' });
  const version = await findNewer();
  if (version === null) {
    setStatus({ state: 'idle', checkedAt: Date.now() });
    return;
  }
  setStatus({ state: 'downloading', version });
  await download();
  setStatus({ state: 'ready', version });
};

export const createUpdater = (deps: UpdaterDeps): Updater => {
  const { source, logger } = deps;
  let status: UpdateStatus = source ? { state: 'idle', checkedAt: null } : { state: 'off' };
  const setStatus = (next: UpdateStatus): void => {
    status = next;
    logger.info('Update status', next);
  };

  const check = async (): Promise<void> => {
    if (!source || !canCheck(status)) return;
    try {
      await findAndDownload(source, setStatus);
    } catch (error) {
      logger.warn("Offtab couldn't get an update", error);
      setStatus({ state: 'failed' });
    }
  };

  const install = async (): Promise<void> => {
    if (!source || status.state !== 'ready') return;
    setStatus({ state: 'installing', version: status.version });
    try {
      await Promise.all([deps.stopApps(), sleep(SHOW_STATUS_MS)]);
      await source.install();
    } catch (error) {
      logger.error("Offtab couldn't install an update", error);
      await deps.restartAfterFailure();
    }
  };

  return {
    getStatus: () => status,
    check,
    install,
    keepChecking: () => {
      void check();
      setInterval(() => void check(), CHECK_INTERVAL_MS);
    },
  };
};
