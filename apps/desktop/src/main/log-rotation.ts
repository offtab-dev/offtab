import { existsSync, renameSync, statSync } from 'node:fs';
import { archivedLogName } from './log-format';

export const MAX_LOG_BYTES = 5_242_880; // 5 MB
/** The current file plus four rotated ones. */
const ARCHIVED_FILES = 4;

/** Shifts `main.log` to `main.1.log`, `main.1.log` to `main.2.log`, and drops the oldest. */
export const rotateLog = (file: string): void => {
  for (let index = ARCHIVED_FILES - 1; index >= 1; index--) {
    const from = archivedLogName(file, index);
    if (existsSync(from)) renameSync(from, archivedLogName(file, index + 1));
  }
  renameSync(file, archivedLogName(file, 1));
};

export const rotateLogIfFull = (file: string): void => {
  const size = statSync(file, { throwIfNoEntry: false })?.size ?? 0;
  if (size >= MAX_LOG_BYTES) rotateLog(file);
};
