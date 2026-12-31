import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AppNode } from '../shared/node-status';
import { DEFAULT_NOTIFICATION_LIMITS } from '../shared/notification-limits';
import { createAppStateStore } from './app-state';
import { builtInNode } from './computer-node';
import { createNodeSetting, lookForNode } from './node-setting';
import { writeNodeShim } from './node-shim';

const INITIAL = {
  hasShownTrayHint: false,
  hasShownKeyringHint: false,
  sidebarCollapsed: false,
  isDoNotDisturb: false,
  notificationLimits: DEFAULT_NOTIFICATION_LIMITS,
  sandboxLevel: 'auto',
  nodeChoice: 'automatic',
  theme: 'dark',
} as const;
const FROM_NVM: AppNode = { path: '/nvm/node', version: '24.14.0', source: 'nvm' };

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-node-'));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

const start = async () => {
  const store = createAppStateStore(INITIAL, logger, join(folder, 'state.json'));
  const find = vi.fn(() => Promise.resolve({ node: FROM_NVM, unusableVersion: null }));
  const writeShim = vi.fn((clients: { nodeRegisterUrl: string }, node: AppNode) =>
    writeNodeShim(clients, node, join(folder, 'bin')),
  );
  const deps = { store, clients: { nodeRegisterUrl: 'file:///register.mts' }, logger, find };
  const setting = await createNodeSetting(await lookForNode(deps), {
    ...deps,
    writeShim,
  });
  return { setting, store, find, writeShim };
};

const shim = (): Promise<string> =>
  readFile(join(folder, 'bin', process.platform === 'win32' ? 'node.cmd' : 'node'), 'utf8');

it('changes the Node for programs that start afterwards', async () => {
  const { setting, store } = await start();
  expect(setting.getNode()).toEqual(FROM_NVM);
  expect(await shim()).toContain(FROM_NVM.path);

  const status = await setting.choose('built-in');
  expect(status).toMatchObject({ choice: 'built-in', node: builtInNode() });
  expect(setting.getNode()).toEqual(builtInNode());
  expect(await shim()).toContain('ELECTRON_RUN_AS_NODE');
  expect(setting.getProgramPath()).not.toContain('/nvm');
  expect(store.get().nodeChoice).toBe('built-in');
});

it('only rewrites the command when the Node has changed', async () => {
  const { setting, find, writeShim } = await start();
  await setting.refresh();
  expect(writeShim).toHaveBeenCalledOnce();

  find.mockResolvedValue({ node: { ...FROM_NVM, path: '/nvm/newer' }, unusableVersion: null });
  await setting.refresh();
  expect(setting.getNode().path).toBe('/nvm/newer');
  expect(await shim()).toContain('/nvm/newer');
});

it('uses a chosen file', async () => {
  const { setting, store } = await start();
  const { choice, node } = await setting.chooseFile(process.execPath);
  expect({ choice, version: node.version }).toEqual({
    choice: 'file',
    version: process.versions.node,
  });
  expect(store.get().nodeFile).toBe(process.execPath);
});

it("refuses a file that isn't Node, and changes nothing", async () => {
  const { setting, store } = await start();
  const file = join(folder, 'notes.txt');
  await writeFile(file, '');
  await expect(setting.chooseFile(file)).rejects.toMatchObject({ code: 'NODE_NOT_USABLE' });
  expect(store.get().nodeChoice).toBe('automatic');
  expect(setting.getNode()).toEqual(FROM_NVM);
});

it('uses the automatic one while the chosen file is missing', async () => {
  const { setting, store } = await start();
  store.update({ nodeChoice: 'file', nodeFile: join(folder, 'gone') });
  expect(await setting.refresh()).toMatchObject({
    choice: 'file',
    node: FROM_NVM,
    isFileUnusable: true,
  });
});
