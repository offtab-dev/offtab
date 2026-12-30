import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { createAppPythonResolver } from './app-python';
import type { AppPython } from './app-python';
import { createAppLogs } from './app-log';
import { CommandRunner } from './command-runner';
import { findPython } from './machine-python';
import type { Python } from './python-probe';
import { createSandbox } from './sandbox';
import type { Sandbox } from './sandbox';

const execute = promisify(execFile);
const TEST_APPS = join(import.meta.dirname, '../../e2e/apps');
const WHEEL = 'greeting_words-1.0-py3-none-any.whl';
const WHEEL_FILES = ['greeting_words.py', 'greeting_words-1.0.dist-info'];

// Starting Python and pip can take more than Vitest's usual 5 seconds on a CI runner.
vi.setConfig({ testTimeout: 60_000 });

/** These tests need a real Python, with pip. */
let python: Python;
let folder: string;
let appFolder: string;
let dataFolder: string;
let commands: CommandRunner;
let sandbox: Sandbox;
let runCommand: MockInstance<CommandRunner['run']>;
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };

beforeAll(async () => {
  python = await findPython();
});

beforeEach(async () => {
  vi.clearAllMocks();
  folder = await mkdtemp(join(tmpdir(), "offtab-python's-"));
  appFolder = join(folder, 'app');
  dataFolder = join(folder, 'data', 'hello');
  await mkdir(appFolder);
  sandbox = createSandbox({
    hiddenPaths: { auto: [], strict: [] },
    getLevel: () => 'auto',
    logger,
  });
  commands = new CommandRunner(createAppLogs(join(folder, 'logs')), sandbox);
  runCommand = vi.spyOn(commands, 'run');
  // pip looks for packages in the app's folder, not on the internet.
  vi.stubEnv('PIP_NO_INDEX', '1');
  vi.stubEnv('PIP_FIND_LINKS', appFolder);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await commands.stopAll();
  await rm(folder, { recursive: true, force: true, maxRetries: 5 });
});

const resolve = (machinePython = python): Promise<AppPython> => {
  const deps = { commands, sandbox, logger, dataRoot: join(folder, 'data') };
  const findMachinePython = () => Promise.resolve(machinePython);
  return createAppPythonResolver({ ...deps, findPython: findMachinePython })('hello', appFolder);
};

const writeRequirements = (text: string) => writeFile(join(appFolder, 'requirements.txt'), text);

const makeWheel = () =>
  execute(python.path, ['-m', 'zipfile', '-c', join(appFolder, WHEEL), ...WHEEL_FILES], {
    cwd: join(TEST_APPS, 'greeting-wheel'),
  });

/** Runs a script that needs the package in the wheel. */
const greet = async ({ path, env }: AppPython): Promise<string> => {
  const options = { env: { ...process.env, ...env } };
  return (await execute(path, [join(TEST_APPS, 'greet.py')], options)).stdout.trim();
};

it("uses the computer's Python for an app with no requirements or venv", async () => {
  expect(await resolve()).toEqual({ path: python.path, env: {} });
});

it("uses the app's own venv, but not a broken one", async () => {
  const venv = join(appFolder, '.venv');
  await execute(python.path, ['-m', 'venv', '--without-pip', venv]);
  const { path, env } = await resolve();
  expect(path.startsWith(venv)).toBe(true);
  expect(env).toEqual({});

  await rm(join(venv, 'pyvenv.cfg'));
  expect((await resolve()).path).toBe(python.path);
});

it('installs requirements once, and again when they or Python change', async () => {
  await makeWheel();
  await writeRequirements('greeting-words==1.0\n');
  // Would stop pip working if it could see the app's files.
  await writeFile(join(appFolder, 'logging.py'), 'raise RuntimeError\n');

  const installed = await resolve();
  expect(installed).toEqual({ path: python.path, env: { PYTHONPATH: join(dataFolder, 'deps') } });
  expect(await greet(installed)).toBe('Hello from a package');
  await resolve();
  expect(runCommand).toHaveBeenCalledTimes(1);

  await writeRequirements('greeting-words\n');
  await resolve();
  expect(runCommand).toHaveBeenCalledTimes(2);
  expect(await greet(await resolve({ ...python, tag: 'another' }))).toBe('Hello from a package');
  expect(runCommand).toHaveBeenCalledTimes(3);
});

it('installs every time when requirements point to a file', async () => {
  await makeWheel();
  await writeRequirements(`./${WHEEL}\n`);
  await resolve();
  await resolve();
  expect(runCommand).toHaveBeenCalledTimes(2);
});

it('keeps the last working packages when installing fails', async () => {
  await makeWheel();
  await writeRequirements('greeting-words==1.0\n');
  await resolve();

  await writeRequirements('greeting-words==2.0\n');
  expect(await greet(await resolve())).toBe('Hello from a package');
  expect(logger.warn).toHaveBeenCalledOnce();
  expect(await readFile(join(folder, 'logs', 'hello.log'), 'utf8')).toContain(
    'greeting-words==2.0',
  );

  // They may not work with another Python.
  await expect(resolve({ ...python, tag: 'another' })).rejects.toMatchObject({
    code: 'PYTHON_PACKAGES_FAILED',
  });
  expect(await greet(await resolve())).toBe('Hello from a package');
});

it('puts the last working packages back if Offtab stopped while swapping them', async () => {
  await makeWheel();
  await writeRequirements('greeting-words==1.0\n');
  await resolve();
  await rename(join(dataFolder, 'deps'), join(dataFolder, 'deps-old'));
  expect(await greet(await resolve())).toBe('Hello from a package');
  expect(runCommand).toHaveBeenCalledTimes(1);
});

it('says when Python has no pip', async () => {
  await writeRequirements('greeting-words\n');
  await expect(resolve({ ...python, hasPip: false })).rejects.toMatchObject({
    code: 'PIP_MISSING',
  });
  expect(runCommand).not.toHaveBeenCalled();
});
