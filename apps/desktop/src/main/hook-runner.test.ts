import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAppLogs } from './app-log';
import { CommandRunner } from './command-runner';
import { HookRunner } from './hook-runner';
import type { HookRun } from './hook-runner';
import { writeNodeShim } from './node-shim';

const isWindows = process.platform === 'win32';
/** Long enough for PowerShell and two Node processes to start. */
const TREE_START_MS = isWindows ? 8000 : 1500;
const SLOW_TEST_MS = 30_000;

// The first PowerShell to start on a CI runner can take more than Vitest's usual 5 seconds.
vi.setConfig({ testTimeout: SLOW_TEST_MS });

let folder: string;
let commands: CommandRunner;
let runner: HookRunner;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "offtab-hook's-"));
  commands = new CommandRunner(createAppLogs(join(folder, 'logs')));
  runner = new HookRunner(commands, join(folder, 'bin'));
});

afterEach(async () => {
  commands.stopAll();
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
  commands.stopAll();
  expect((await result).outcome).toBe('failed');
  await vi.waitFor(() => {
    expect(pids.filter(isRunning)).toEqual([]);
  });
});

it("puts Offtab's node first on the PATH", async () => {
  // Stands in for Electron: any program whose path needs quoting.
  const program = join(folder, isWindows ? 'fake electron.cmd' : 'fake electron');
  await writeFile(program, isWindows ? '@echo from offtab %1' : '#!/bin/sh\necho "from offtab $1"');
  await chmod(program, 0o755);
  await writeNodeShim(program, join(folder, 'bin'));
  await run('node hello');
  expect(await readLog()).toContain('from offtab hello');
});
