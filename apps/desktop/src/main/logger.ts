import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { LogFunctions } from 'electron-log';
import log from 'electron-log/main';
import { DATA_DIR } from './data-folder';
import { formatLogEntry } from './log-format';
import { MAX_LOG_BYTES, rotateLog } from './log-rotation';

export const LOG_DIR = join(DATA_DIR, 'logs');
const LOG_FILE = join(LOG_DIR, 'main.log');

/** Writes JSON lines to `~/.offtab/logs/main.log`, redacting secrets. Call once at startup. */
export const setUpLogging = (): void => {
  mkdirSync(LOG_DIR, { recursive: true, mode: 0o700 });
  const { file, console } = log.transports;
  file.resolvePathFn = () => LOG_FILE;
  file.maxSize = MAX_LOG_BYTES;
  file.writeOptions = { flag: 'a', mode: 0o600, encoding: 'utf8' };
  file.archiveLogFn = (oldFile) => {
    rotateLog(oldFile.path);
  };
  file.format = ({ message }) => [formatLogEntry(message)];
  console.format = ({ message }) => [formatLogEntry(message)];
  console.level = process.env.NODE_ENV === 'production' ? false : 'debug';
};

export type Logger = Pick<LogFunctions, 'error' | 'warn' | 'info' | 'debug'>;

/** A logger whose entries carry `scope`, such as `ipc` or `app:matchday`. */
export const createLogger = (scope: string): Logger => log.scope(scope);
