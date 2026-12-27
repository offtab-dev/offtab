import { execFile } from 'node:child_process';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSandbox } from './sandbox';
import type { Sandbox } from './sandbox';

const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
let folder: string;
let secrets: string;
let sandbox: Sandbox;

beforeEach(async () => {
  logger.warn.mockClear();
  folder = await mkdtemp(join(tmpdir(), "offtab sandbox's-"));
  secrets = join(folder, 'my secrets');
  await mkdir(secrets);
  await writeFile(join(secrets, 'key'), 'private');
  sandbox = createSandbox({ folders: [secrets, join(folder, 'missing')], logger });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true, force: true });
});

/** What a program prints when it runs in the sandbox. */
const run = async (program: string, ...args: string[]): Promise<string> => {
  const wrapped = await sandbox.wrap({ program, args });
  return (await promisify(execFile)(wrapped.program, wrapped.args)).stdout.trim();
};

const isLinux = process.platform === 'linux';
const isMac = process.platform === 'darwin';

describe.runIf(isLinux || isMac)('on Linux and macOS', () => {
  const expectHidden = async (path: string): Promise<void> => {
    if (isLinux) expect(await run('ls', '-A', path)).toBe('');
    else await expect(run('ls', '-A', path)).rejects.toThrow('Operation not permitted');
  };

  it('hides a folder, and leaves the real one alone', async () => {
    await expectHidden(secrets);
    await expect(run('cat', join(secrets, 'key'))).rejects.toThrow();
    await expect(run('touch', join(secrets, 'new'))).rejects.toThrow();
    expect(await run('ls', folder)).toBe('my secrets');
    expect(await readdir(secrets)).toEqual(['key']);
    expect(await readFile(join(secrets, 'key'), 'utf8')).toBe('private');
  });

  it('hides what a symlink points to', async () => {
    const link = join(folder, 'link');
    await symlink(secrets, link);
    sandbox = createSandbox({ folders: [link], logger });
    await expectHidden(secrets);
  });

  it('runs programs as the user, with their arguments and exit code', async () => {
    expect(await run('id', '-un')).toBe(userInfo().username);
    const made = join(folder, 'made');
    await run('touch', made);
    expect((await stat(made)).uid).toBe(userInfo().uid);
    expect(await run('printf', '%s|', 'a b', "it's", '')).toBe("a b|it's||");
    await expect(run('sh', '-c', 'exit 3')).rejects.toMatchObject({ code: 3 });
  });
});

it.runIf(isLinux)("doesn't let a program uncover a folder on Linux", async () => {
  await expect(run('umount', secrets)).rejects.toThrow();
  const undo = ['--user', '--map-root-user', '--mount', 'umount', secrets];
  await expect(run('unshare', ...undo)).rejects.toThrow();
  const outside = join('/proc', String(process.pid), 'root', secrets, 'key');
  await expect(run('cat', outside)).rejects.toThrow('Permission denied');
});

it.runIf(isMac)('hides a folder on macOS that is made later', async () => {
  const missing = join(await realpath(folder), 'missing');
  sandbox = createSandbox({ folders: [missing], logger });
  await expect(run('mkdir', missing)).rejects.toThrow('Operation not permitted');
});

it('runs programs as they are when there is no sandbox, and warns once', async () => {
  vi.stubEnv('PATH', folder);
  const program = { program: 'ls', args: [secrets] };
  expect(await sandbox.wrap(program)).toEqual(program);
  expect(await sandbox.wrap(program)).toEqual(program);
  expect(await sandbox.isAvailable()).toBe(false);
  expect(logger.warn).toHaveBeenCalledTimes(process.platform === 'win32' ? 0 : 1);
});
