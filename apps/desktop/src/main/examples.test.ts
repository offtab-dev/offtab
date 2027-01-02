import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { ipcContract } from '../shared/ipc-contract';
import { EXAMPLE_NAMES } from '../shared/examples';
import { listExamples } from './examples';

const DESKTOP = join(import.meta.dirname, '../..');
const EXAMPLES = join(DESKTOP, '../../examples');

it('lists each example with what its app.json says', async () => {
  const examples = await listExamples(EXAMPLES);
  expect(examples.map(({ name }) => name)).toEqual(EXAMPLE_NAMES);
  expect(examples[0]).toEqual({
    name: 'umbrella',
    displayName: 'Umbrella',
    description: 'Tells you before it rains.',
    icon: 'Umbrella',
    color: 'purple',
  });
});

it('gives a clear message when the examples are missing', async () => {
  await expect(listExamples(join(EXAMPLES, 'nowhere'))).rejects.toMatchObject({
    code: 'EXAMPLES_UNAVAILABLE',
  });
});

it('only adds the ones it lists', () => {
  const { request } = ipcContract['examples.add'];
  expect(request.safeParse({ name: 'umbrella' }).success).toBe(true);
  for (const name of ['matchday', '../starter', 'umbrella/lib', '']) {
    expect(request.safeParse({ name }).success).toBe(false);
  }
});

it('has the same ones in the installers', async () => {
  const config = await readFile(join(DESKTOP, 'electron-builder.yml'), 'utf8');
  const packed = [...config.matchAll(/- '([a-z-]+)\/\*\*'/g)].map(([, name]) => name);
  expect(packed.toSorted()).toEqual([...EXAMPLE_NAMES].toSorted());
});
