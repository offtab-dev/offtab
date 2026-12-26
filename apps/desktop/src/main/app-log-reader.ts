import { open, stat } from 'node:fs/promises';
import { stripVTControlCharacters } from 'node:util';
import { archivedLogName } from './log-format';

const MAX_LINES = 1000;
const MAX_BYTES = 262_144;

export interface LogTail {
  /** Changes when the log does. */
  readonly stamp: string;
  /** `null` when the log hasn't changed. */
  readonly text: string | null;
}

const stampOf = async (file: string): Promise<string> => {
  try {
    const { size, mtimeMs } = await stat(file);
    return `${String(size)} ${String(mtimeMs)}`;
  } catch {
    return 'none';
  }
};

/** The end of a file, from the start of a line. Empty if there's no file. */
const readEnd = async (file: string): Promise<string> => {
  try {
    await using handle = await open(file);
    const { size } = await handle.stat();
    const start = Math.max(0, size - MAX_BYTES);
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(size - start), {
      position: start,
    });
    const text = buffer.toString('utf8', 0, bytesRead);
    return start === 0 ? text : text.slice(text.indexOf('\n') + 1);
  } catch {
    return '';
  }
};

/** Reads the last lines of a log, without colour codes. `knownStamp` is the last one the caller saw. */
export const readLogTail = async (file: string, knownStamp: string | null): Promise<LogTail> => {
  const stamp = await stampOf(file);
  if (stamp === knownStamp) return { stamp, text: null };

  // A full log is set aside, so the lines before this one may be in the last file.
  const text = (await readEnd(archivedLogName(file, 1))) + (await readEnd(file));
  const lines = stripVTControlCharacters(text).trimEnd().split('\n');
  return { stamp, text: lines.slice(-MAX_LINES).join('\n') };
};
