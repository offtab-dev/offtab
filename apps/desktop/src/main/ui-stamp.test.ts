import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { stampUiFolder } from './ui-stamp';

let app: string;

beforeEach(async () => {
  app = await mkdtemp(join(tmpdir(), 'offtab-ui-stamp-'));
  await mkdir(join(app, 'ui', 'assets'), { recursive: true });
  await writeFile(join(app, 'ui', 'index.js'), 'one');
  await writeFile(join(app, 'ui', 'assets', 'style.css'), 'one');
});

afterEach(async () => {
  await rm(app, { recursive: true, force: true });
});

it('changes only when a file in the ui folder does', async () => {
  const first = await stampUiFolder(app);
  await writeFile(join(app, 'app.json'), '{}');
  expect(await stampUiFolder(app)).toBe(first);

  await writeFile(join(app, 'ui', 'assets', 'style.css'), 'longer');
  const edited = await stampUiFolder(app);
  expect(edited).not.toBe(first);

  await rm(join(app, 'ui', 'index.js'));
  expect(await stampUiFolder(app)).not.toBe(edited);
});

it('copes with no folder', async () => {
  await rm(join(app, 'ui'), { recursive: true });
  expect(await stampUiFolder(app)).toBe('none');
  expect(await stampUiFolder(undefined)).toBe('none');
});
