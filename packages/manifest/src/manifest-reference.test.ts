import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { createManifestReference } from './manifest-reference.ts';

const DOCS_FILE = new URL('../../../docs/app-json.md', import.meta.url);

it('matches docs/app-json.md (if not, run `pnpm docs:reference`)', async () => {
  expect(await readFile(DOCS_FILE, 'utf8')).toContain(createManifestReference());
});

it('describes every field', () => {
  expect(createManifestReference()).not.toMatch(/\|\s+\|$/m);
});
