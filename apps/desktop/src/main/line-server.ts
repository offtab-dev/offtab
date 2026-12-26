import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { chmod, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import type { Server, Socket } from 'node:net';
import { join } from 'node:path';

const OWNER_ONLY = 0o600;
const MAX_LINE_CHARS = 1_000_000;
const isWindows = process.platform === 'win32';

/** Gives the reply to a line, also without its line break. */
export type AnswerLine = (line: string) => Promise<string>;

/** Windows has no socket files. There, the random name stops another program taking it first. */
export const socketPathIn = (folder: string): string =>
  isWindows ? String.raw`\\.\pipe\offtab-${randomUUID()}` : join(folder, 'offtab.sock');

/** Replies can be in a different order from the lines. */
const answerLines = (socket: Socket, answer: AnswerLine): void => {
  let pending = '';
  const reply = async (line: string): Promise<void> => {
    const text = await answer(line);
    if (socket.writable) socket.write(`${text}\n`);
  };
  socket.setEncoding('utf8');
  // The other end has gone. There's nobody to tell.
  socket.on('error', () => undefined);
  socket.on('data', (text: string) => {
    const lines = (pending + text).split('\n');
    pending = lines.pop() ?? '';
    for (const line of lines) void reply(line);
    if (pending.length > MAX_LINE_CHARS) socket.destroy();
  });
};

export const createLineServer = (answer: AnswerLine): Server =>
  createServer((socket) => {
    answerLines(socket, answer);
  });

/** Listens on a path from `socketPathIn`. On Linux and macOS, only this user can connect. */
export const listenOn = async (server: Server, path: string): Promise<void> => {
  // A crash leaves the old one behind.
  if (!isWindows) await rm(path, { force: true });
  server.listen(path);
  await once(server, 'listening');
  if (!isWindows) await chmod(path, OWNER_ONLY);
};
