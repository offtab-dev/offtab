import type { UpdateStatus } from '../shared/update-status';
import type { Logger } from './logger';

/** Four hours. */
export const CHECK_INTERVAL_MS = 14_400_000;

/** Where updates come from. */
export interface UpdateSource {
  /** The newest version, or `null` when this is it. */
  readonly findNewer: () => Promise<string | null>;
  /** Downloads the version that `findNewer` found. */
  readonly download: () => Promise<void>;
}

export interface Updater {
  readonly getStatus: () => UpdateStatus;
  /** Looks for a newer version and downloads it. Never throws: the status says if it failed. */
  readonly check: () => Promise<void>;
  /** Checks now, then every few hours. */
  readonly keepChecking: () => void;
}

interface UpdaterDeps {
  /** `undefined` when this Offtab can't update itself. */
  readonly source: UpdateSource | undefined;
  readonly logger: Logger;
}

/** A downloaded update stays as it is: checking again could replace the file while it installs. */
const canCheck = ({ state }: UpdateStatus): boolean => state === 'idle' || state === 'failed';

export const createUpdater = ({ source, logger }: UpdaterDeps): Updater => {
  let status: UpdateStatus = source ? { state: 'idle', checkedAt: null } : { state: 'off' };

  const findAndDownload = async ({ findNewer, download }: UpdateSource): Promise<void> => {
    status = { state: 'checking' };
    const version = await findNewer();
    if (version === null) {
      status = { state: 'idle', checkedAt: Date.now() };
      return;
    }
    status = { state: 'downloading', version };
    await download();
    status = { state: 'ready', version };
    logger.info('An update is ready', { version });
  };

  const check = async (): Promise<void> => {
    if (!source || !canCheck(status)) return;
    try {
      await findAndDownload(source);
    } catch (error) {
      logger.warn("Offtab couldn't get an update", error);
      status = { state: 'failed' };
    }
  };

  return {
    getStatus: () => status,
    check,
    keepChecking: () => {
      void check();
      setInterval(() => void check(), CHECK_INTERVAL_MS);
    },
  };
};
