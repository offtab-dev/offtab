import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createAppLogs } from './app-log';
import { MAX_LOG_BYTES } from './log-rotation';

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-log-'));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

it('starts a new file when the log is full', async () => {
  const log = createAppLogs(folder)('hello');
  log.write(Buffer.alloc(MAX_LOG_BYTES, 'x'));
  log.write(Buffer.from('later'));
  log.close();
  expect(await readFile(join(folder, 'hello.log'), 'utf8')).toBe('later');
  expect(existsSync(join(folder, 'hello.1.log'))).toBe(true);
});

// Every write to this file fails as if the disk were full.
it.skipIf(!existsSync('/dev/full'))('carries on when the disk is full', async () => {
  await symlink('/dev/full', join(folder, 'hello.log'));
  const log = createAppLogs(folder)('hello');
  log.write(Buffer.from('lost'));
  log.note('backend', 'also lost');
  log.close();
});
