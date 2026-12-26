import { closeSync, fstatSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { MAX_LOG_BYTES, rotateLogIfFull } from './log-rotation';

const OWNER_ONLY = 0o600;

/** An app's log, with the output of everything Offtab runs for it. */
export interface AppLog {
  /** The open file, for a process to write to directly. A later `write` may close it. */
  readonly getFile: () => number;
  readonly write: (output: Uint8Array) => void;
  /** Adds a line from Offtab. `label` is what it's about, such as `onInstall`. */
  readonly note: (label: string, text: string) => void;
  readonly close: () => void;
}

export type OpenAppLog = (appName: string) => AppLog;

export const appLogFile = (logDir: string, appName: string): string =>
  join(logDir, `${appName}.log`);

/** Opens an app's log. A full log is set aside first, and a new one started. */
export const createAppLogs =
  (logDir: string): OpenAppLog =>
  (appName) => {
    const file = appLogFile(logDir, appName);
    const open = (): number => {
      mkdirSync(logDir, { recursive: true, mode: 0o700 });
      rotateLogIfFull(file);
      return openSync(file, 'a', OWNER_ONLY);
    };
    let fd = open();

    return {
      getFile: () => fd,
      write: (output) => {
        writeSync(fd, output);
        if (fstatSync(fd).size < MAX_LOG_BYTES) return;
        closeSync(fd);
        fd = open();
      },
      note: (label, text) => {
        writeSync(fd, `[${new Date().toISOString()}] ${label}: ${text}\n`);
      },
      close: () => {
        closeSync(fd);
      },
    };
  };
