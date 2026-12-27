import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getOfftabInfo } from 'offtab';
import { callOfftab } from 'offtab/call-offtab.mts';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startAppCallServer } from './app-call-server';
import type { AppCallServer } from './app-call-server';
import { IpcDispatcher } from './ipc-dispatcher';

const INFO = { name: 'Offtab', version: '1.0.0', platform: 'linux' };

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const dispatcher = new IpcDispatcher();
dispatcher.handle('app.getInfo', () => INFO);

let folder: string;
let server: AppCallServer;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-client-'));
  server = await startAppCallServer(logger, folder);
  server.serve(dispatcher);
  for (const [name, value] of Object.entries(server.admit('hello').env)) vi.stubEnv(name, value);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  server.close();
  await rm(folder, { recursive: true, force: true });
});

it('calls Offtab, several times at once', async () => {
  expect(await Promise.all([getOfftabInfo(), getOfftabInfo()])).toEqual([INFO, INFO]);
});

it('throws what Offtab refused', async () => {
  await expect(callOfftab('apps.list')).rejects.toMatchObject({
    name: 'OfftabError',
    code: 'FORBIDDEN_CHANNEL',
  });
});

it("says so when Offtab can't be reached, or didn't start the program", async () => {
  vi.stubEnv('OFFTAB_SOCKET', join(folder, 'gone.sock'));
  await expect(getOfftabInfo()).rejects.toMatchObject({ code: 'OFFTAB_UNREACHABLE' });
  vi.stubEnv('OFFTAB_SOCKET', undefined);
  await expect(getOfftabInfo()).rejects.toMatchObject({ code: 'NOT_IN_OFFTAB' });
});
