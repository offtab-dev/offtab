import { chmod, copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { getOfftabInfo } from 'offtab';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startAppCallServer } from './app-call-server';
import type { AppCallServer } from './app-call-server';
import { createAppLogs } from './app-log';
import { writeClientFiles } from './client-files';
import type { ClientFiles } from './client-files';
import { CommandRunner } from './command-runner';
import { builtInNode } from './computer-node';
import { HookRunner } from './hook-runner';
import type { HookRun } from './hook-runner';
import { IpcDispatcher } from './ipc-dispatcher';
import { findPython } from './machine-python';
import { writeNodeShim } from './node-shim';
import { createSandbox } from './sandbox';

const isWindows = process.platform === 'win32';
/** Long enough for PowerShell and two Node processes to start. */
const TREE_START_MS = isWindows ? 8000 : 1500;
const SLOW_TEST_MS = 30_000;

// The first PowerShell to start on a CI runner can take more than Vitest's usual 5 seconds.
vi.setConfig({ testTimeout: SLOW_TEST_MS });

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
let folder: string;
let commands: CommandRunner;
let runner: HookRunner;
let callServer: AppCallServer;
let clients: ClientFiles;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "offtab-hook's-"));
  const sandbox = createSandbox({
    hiddenPaths: { auto: [], strict: [] },
    getLevel: () => 'auto',
    logger,
  });
  commands = new CommandRunner(createAppLogs(join(folder, 'logs')), sandbox);
  callServer = await startAppCallServer(logger, folder);
  // The space becomes `%20` in the URL that the `node` shim passes on.
  clients = await writeClientFiles(join(folder, 'my lib'));
  runner = new HookRunner({
    commands,
    nodeSetting: {
      getProgramPath: () =>
        Promise.resolve([join(folder, 'bin'), process.env.PATH ?? ''].join(delimiter)),
    },
    clients,
    callServer,
    dataRoot: join(folder, 'data'),
  });
});

afterEach(async () => {
  await commands.stopAll();
  callServer.close();
  await rm(folder, { recursive: true, force: true, maxRetries: 5 });
});

const run = (command: string, changes: Partial<HookRun> = {}) =>
  runner.run({
    appName: 'hello',
    hook: 'onInstall',
    command,
    cwd: folder,
    timeoutMs: SLOW_TEST_MS,
    ...changes,
  });
const readLog = () => readFile(join(folder, 'logs', 'hello.log'), 'utf8');

const isRunning = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/** A script that starts another process, writes both ids to `pids` and never ends. */
const writeEndlessTree = () =>
  writeFile(
    join(folder, 'tree.cjs'),
    `const { spawn } = require('node:child_process');
    const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
    require('node:fs').writeFileSync('pids', process.pid + ' ' + child.pid);
    setInterval(() => {}, 1000);`,
  );
const readPids = async () => (await readFile(join(folder, 'pids'), 'utf8')).split(' ').map(Number);

it('runs in the app folder with extra variables, and logs the output', async () => {
  await writeFile(join(folder, 'hook.cjs'), 'console.log("keep", process.env.KEEP_DATA)');
  expect(await run('node hook.cjs', { env: { KEEP_DATA: '1' } })).toEqual({ outcome: 'ok' });
  const log = await readLog();
  expect(log).toContain('onInstall: node hook.cjs');
  expect(log).toContain('keep 1');
});

it('reports a failing command', async () => {
  expect(await run('exit 3')).toEqual({ outcome: 'failed', exitCode: 3 });
  expect(await readLog()).toContain('exit code 3');
});

it('reports a folder that has gone', async () => {
  const result = await run('exit 0', { cwd: join(folder, 'gone') });
  expect(result.outcome).toBe('not-started');
});

it('stops everything the hook started when it runs out of time', async () => {
  await writeEndlessTree();
  expect(await run('node tree.cjs', { timeoutMs: TREE_START_MS })).toEqual({
    outcome: 'timeout',
  });
  const pids = await readPids();
  expect(pids).toHaveLength(2);
  await vi.waitFor(() => {
    expect(pids.filter(isRunning)).toEqual([]);
  });
});

it('stops running hooks when Offtab quits', async () => {
  await writeEndlessTree();
  const result = run('node tree.cjs');
  const pids = await vi.waitFor(readPids, { timeout: SLOW_TEST_MS });
  expect(commands.isBusy()).toBe(true);
  const refused = expect(result).rejects.toMatchObject({ code: 'OFFTAB_CLOSING' });
  await commands.stopAll();
  await refused;
  await vi.waitFor(() => {
    expect(pids.filter(isRunning)).toEqual([]);
  });
});

it('starts nothing once Offtab is closing', async () => {
  await commands.stopAll();
  await expect(run('echo hi > ran')).rejects.toMatchObject({ code: 'OFFTAB_CLOSING' });
  await expect(readFile(join(folder, 'ran'))).rejects.toThrow('ENOENT');
});

it("puts Offtab's node first on the PATH", async () => {
  // Stands in for Electron: any program whose path needs quoting.
  const program = join(folder, isWindows ? 'fake electron.cmd' : 'fake electron');
  // The first two arguments load the `offtab` module.
  await writeFile(program, isWindows ? '@echo from offtab %3' : '#!/bin/sh\necho "from offtab $3"');
  await chmod(program, 0o755);
  const nodeRegisterUrl = 'file:///register.mts';
  const node = { path: program, version: '24.14.0', source: 'computer' } as const;
  const path = await writeNodeShim({ nodeRegisterUrl }, node, join(folder, 'bin'));
  // Its npm is beside it, and mustn't hide the user's other programs.
  expect(path.split(delimiter).at(-1)).toBe(folder);
  await run('node hello');
  expect(await readLog()).toContain('from offtab hello');
});

const pythonCommand = async (): Promise<string> =>
  `${isWindows ? '& ' : ''}"${(await findPython()).path}"`;

it.each([
  ['ask-offtab.ts', () => 'node'],
  ['ask_offtab.py', pythonCommand],
])('lets a hook call Offtab as its app with %s, until it ends', async (file, findProgram) => {
  const dispatcher = new IpcDispatcher(() => undefined);
  const getInfo = vi.fn(() => ({ name: 'Offtab', version: '1.0.0', platform: 'linux' }));
  dispatcher.handle('app.getInfo', getInfo);
  callServer.serve(dispatcher);
  const admit = vi.spyOn(callServer, 'admit');
  await writeNodeShim(clients, builtInNode(), join(folder, 'bin'));
  await copyFile(join(import.meta.dirname, '../../e2e/backends', file), join(folder, file));

  expect(await run(`${await findProgram()} ${file}`)).toEqual({ outcome: 'ok' });
  expect(await readLog()).toContain('called Offtab');
  expect(getInfo).toHaveBeenCalledWith(undefined, { kind: 'app', name: 'hello' });

  const { env } = admit.mock.results[0]?.value as ReturnType<AppCallServer['admit']>;
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  await expect(getOfftabInfo()).rejects.toMatchObject({ code: 'WRONG_TOKEN' });
  vi.unstubAllEnvs();
});
