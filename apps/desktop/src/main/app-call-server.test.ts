import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { connect } from 'node:net';
import type { Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startAppCallServer } from './app-call-server';
import type { AppCallServer } from './app-call-server';
import { IpcDispatcher } from './ipc-dispatcher';

const isWindows = process.platform === 'win32';
const INFO = { name: 'Offtab', version: '1.0.0', platform: 'linux' };
const PERMISSION_BITS = 0o777;

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const getInfo = vi.fn(() => INFO);
let folder: string;
let server: AppCallServer;
let sockets: Socket[];

const dispatcher = new IpcDispatcher(() => undefined);
dispatcher.handle('app.getInfo', getInfo);

beforeEach(async () => {
  vi.clearAllMocks();
  sockets = [];
  folder = await mkdtemp(join(tmpdir(), 'offtab-calls-'));
  // Left by a crash.
  await writeFile(join(folder, 'offtab.sock'), '');
  server = await startAppCallServer(logger, folder);
});

afterEach(async () => {
  for (const socket of sockets) socket.destroy();
  server.close();
  await rm(folder, { recursive: true, force: true });
});

const admit = (name: string) => {
  const { env, revoke } = server.admit(name);
  return { path: env.OFFTAB_SOCKET ?? '', token: env.OFFTAB_TOKEN ?? '', revoke };
};

const open = async (path: string) => {
  const socket = connect(path);
  sockets.push(socket);
  await once(socket, 'connect');
  const lines = createInterface({ input: socket });
  // Hanging up can reach this end as an error.
  socket.on('error', () => undefined);
  lines.on('error', () => undefined);
  const send = (text: string): void => {
    socket.write(text);
  };
  const nextReply = async (): Promise<unknown> => {
    const [line] = (await once(lines, 'line')) as [string];
    return JSON.parse(line);
  };
  return { socket, send, nextReply };
};

const callWith = (token: string, changes: object = {}): string =>
  `${JSON.stringify({ version: 1, id: 7, token, method: 'app.getInfo', ...changes })}\n`;

it('passes a call on as the app that the token belongs to', async () => {
  server.serve(dispatcher);
  const { path, token } = admit('hello');
  admit('other');
  const { send, nextReply } = await open(path);
  send(callWith(token));
  expect(await nextReply()).toEqual({ id: 7, result: INFO });
  expect(getInfo).toHaveBeenCalledWith(undefined, { kind: 'app', name: 'hello' });
});

it('refuses a wrong token, and one whose process has ended', async () => {
  server.serve(dispatcher);
  const { path, token, revoke } = admit('hello');
  const { send, nextReply } = await open(path);
  const refused = { id: 7, error: { code: 'WRONG_TOKEN' } };
  send(callWith('guess'));
  expect(await nextReply()).toMatchObject(refused);
  revoke();
  send(callWith(token));
  expect(await nextReply()).toMatchObject(refused);
  expect(getInfo).not.toHaveBeenCalled();
  expect(JSON.stringify(logger.warn.mock.calls)).not.toContain(token);
});

it("refuses what isn't meant for apps, or isn't a call", async () => {
  server.serve(dispatcher);
  const { path, token } = admit('hello');
  const { send, nextReply } = await open(path);
  send(callWith(token, { method: 'apps.enable', params: { name: 'hello' } }));
  expect(await nextReply()).toMatchObject({ id: 7, error: { code: 'FORBIDDEN_CHANNEL' } });
  send(callWith(token, { version: 2 }));
  expect(await nextReply()).toMatchObject({ id: 7, error: { code: 'UNSUPPORTED_VERSION' } });
  send('hello\n');
  expect(await nextReply()).toMatchObject({ id: null, error: { code: 'INVALID_MESSAGE' } });
});

it('reads a call that arrives in pieces, before Offtab is ready for it', async () => {
  const { path, token } = admit('hello');
  const { send, nextReply } = await open(path);
  const call = callWith(token);
  const reply = nextReply();
  send(call.slice(0, 20));
  await new Promise((resolve) => setTimeout(resolve, 50));
  send(call.slice(20));
  server.serve(dispatcher);
  expect(await reply).toEqual({ id: 7, result: INFO });
});

it('hangs up on a message that never ends', async () => {
  const { path } = admit('hello');
  const { socket, send } = await open(path);
  const closed = new Promise((resolve) => socket.once('close', resolve));
  send('x'.repeat(1_100_000));
  await closed;
});

it.skipIf(isWindows)('keeps its socket private, and removes it at the end', async () => {
  const { path } = admit('hello');
  expect((await stat(path)).mode & PERMISSION_BITS).toBe(0o600);
  server.close();
  await vi.waitFor(() => {
    expect(existsSync(path)).toBe(false);
  });
});

it.skipIf(isWindows)("says so when it can't listen, and carries on", async () => {
  const broken = await startAppCallServer(logger, join(folder, 'gone'));
  expect(logger.error).toHaveBeenCalled();
  broken.close();
});
