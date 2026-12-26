import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { isFromOfftab } from 'offtab';
import { afterEach, expect, it, vi } from 'vitest';
import requests from '../../e2e/signatures/requests.json';
import { writeClientFiles } from './client-files';
import { findPython } from './machine-python';
import { signRequest } from './proxy-signature';

const { secret, now, cases } = requests;
const valid = cases.filter(({ isValid }) => isValid);
const validNames = valid.map(({ name }) => name);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const accepts = ({ method, path, header, body }: (typeof cases)[number]): boolean =>
  isFromOfftab({ method, url: path, headers: { 'x-offtab-proxy': header } }, body);

it.each(valid)('Offtab signs $name', ({ method, path, header = '', body }) => {
  const parts = { timestamp: Number.parseInt(header), method, target: path };
  expect(signRequest(secret, { ...parts, body: Buffer.from(body) })).toBe(header);
});

it('the Node client accepts only valid requests', () => {
  vi.useFakeTimers({ now: now * 1000 });
  vi.stubEnv('OFFTAB_SECRET', secret);
  expect(cases.filter(accepts).map(({ name }) => name)).toEqual(validNames);

  vi.stubEnv('OFFTAB_SECRET', undefined);
  expect(cases.filter(accepts)).toEqual([]);
});

it('the Python client accepts the same ones', { timeout: 30_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'offtab-clients-'));
  try {
    const { pythonFolder } = await writeClientFiles(folder);
    const script = join(import.meta.dirname, '../../e2e/signatures/check.py');
    const env = { ...process.env, PYTHONPATH: pythonFolder };
    const { stdout } = await promisify(execFile)((await findPython()).path, [script], { env });
    expect(JSON.parse(stdout)).toEqual(validNames);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
