import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { adviseOnFailure } from './backend-advice';

const START = 'starting server.js with Node 24.14.0 from nvm';
const REFUSED = 'was compiled against a different Node.js version using\nNODE_MODULE_VERSION 108.';

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-advice-'));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

const adviceFor = async (text: string): Promise<string | undefined> => {
  const file = join(folder, 'hello.log');
  await writeFile(file, text);
  return adviseOnFailure(file, START);
};

it('says what to do about packages made for another Node', async () => {
  expect(await adviceFor(`${START}\nThe module 'a.node'\n${REFUSED}\n`)).toContain(
    'Delete node_modules',
  );
});

it('ignores other failures, and ones before the last start', async () => {
  expect(await adviceFor(`${START}\nError: no\n`)).toBeUndefined();
  expect(await adviceFor(`${START}\n${REFUSED}\n${START}\nError: no\n`)).toBeUndefined();
});
