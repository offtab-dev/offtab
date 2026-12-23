import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import type { LogFunctions } from 'electron-log';
import log from 'electron-log/main';
import { DATA_DIR } from './data-folder';
import { archivedLogName, formatLogEntry } from './log-format';

export const LOG_DIR = join(DATA_DIR, 'logs');
const LOG_FILE = join(LOG_DIR, 'main.log');
const MAX_LOG_BYTES = 5_242_880; // 5 MB
/** The current file plus four rotated ones. */
const ARCHIVED_FILES = 4;

/** Shifts `main.log` to `main.1.log`, `main.1.log` to `main.2.log`, and drops the oldest. */
const rotate = (file: string): void => {
  for (let index = ARCHIVED_FILES - 1; index >= 1; index--) {
    const from = archivedLogName(file, index);
    if (existsSync(from)) renameSync(from, archivedLogName(file, index + 1));
  }
  renameSync(file, archivedLogName(file, 1));
};

/** Writes JSON lines to `~/.offtab/logs/main.log`, redacting secrets. Call once at startup. */
export const setUpLogging = (): void => {
  mkdirSync(LOG_DIR, { recursive: true, mode: 0o700 });
  const { file, console } = log.transports;
  file.resolvePathFn = () => LOG_FILE;
  file.maxSize = MAX_LOG_BYTES;
  file.writeOptions = { flag: 'a', mode: 0o600, encoding: 'utf8' };
  file.archiveLogFn = (oldFile) => {
    rotate(oldFile.path);
  };
  file.format = ({ message }) => [formatLogEntry(message)];
  console.format = ({ message }) => [formatLogEntry(message)];
  console.level = process.env.NODE_ENV === 'production' ? false : 'debug';
};

export type Logger = Pick<LogFunctions, 'error' | 'warn' | 'info' | 'debug'>;

/** A logger whose entries carry `scope`, such as `ipc` or `app:matchday`. */
export const createLogger = (scope: string): Logger => log.scope(scope);
