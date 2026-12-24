import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import type { OfftabApi } from '../src/preload';
import { expect, test } from './fixtures';

const DISCOVERY_TIMEOUT_MS = 5000;

const statesIn = (page: Page) =>
  page.evaluate(async () => {
    const { offtab } = globalThis as unknown as { offtab: OfftabApi };
    const { apps } = await offtab.invoke('apps.list');
    return apps.map(({ folder, state }) => `${folder}: ${state}`);
  });

test('app folders are noticed as they come and go', async ({ home, window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
  expect(await statesIn(window)).toEqual([]);

  const folder = join(home.dir, 'offtab-apps', 'hello');
  await mkdir(folder);
  const manifest = { name: 'hello', version: '1.0.0', displayName: 'Hello', description: 'Hi.' };
  await writeFile(join(folder, 'app.json'), JSON.stringify(manifest));
  await expect
    .poll(() => statesIn(window), { timeout: DISCOVERY_TIMEOUT_MS })
    .toEqual(['hello: new']);

  await rm(folder, { recursive: true });
  await expect.poll(() => statesIn(window), { timeout: DISCOVERY_TIMEOUT_MS }).toEqual([]);
});
