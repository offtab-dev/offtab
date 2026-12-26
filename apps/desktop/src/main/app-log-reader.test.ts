import { appendFile, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { readLogTail } from './app-log-reader';

let folder: string;
let file: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-log-'));
  file = join(folder, 'hello.log');
});

afterEach(() => rm(folder, { recursive: true, force: true }));

const linesUpTo = (count: number): string =>
  Array.from({ length: count }, (_, index) => `line ${String(index + 1)}\n`).join('');

it('reads the log only when it has changed', async () => {
  const none = await readLogTail(file, null);
  expect(none.text).toBe('');

  await writeFile(file, 'one\n\u001B[1m two\u001B[0m\n');
  const { stamp, text } = await readLogTail(file, none.stamp);
  expect(text).toBe('one\n two');
  expect(await readLogTail(file, stamp)).toEqual({ stamp, text: null });

  await appendFile(file, 'three\n');
  expect((await readLogTail(file, stamp)).text).toBe('one\n two\nthree');
});

it('keeps the last 1000 lines, across a log that was set aside', async () => {
  await writeFile(file, linesUpTo(1500));
  await rename(file, join(folder, 'hello.1.log'));
  await writeFile(file, 'newest\n');
  const lines = (await readLogTail(file, null)).text?.split('\n') ?? [];
  expect([lines.length, lines[0], lines.at(-1)]).toEqual([1000, 'line 502', 'newest']);
});

it('starts at a whole line of a large log', async () => {
  await writeFile(file, `${'é'.repeat(200_000)}\n${'ü'.repeat(100_000)}\nlast\n`);
  expect((await readLogTail(file, null)).text).toBe(`${'ü'.repeat(100_000)}\nlast`);
});
