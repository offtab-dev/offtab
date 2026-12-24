import { readFile, writeFile } from 'node:fs/promises';
import { createManifestReference } from '../src/manifest-reference.ts';

const DOCS_FILE = new URL('../../../docs/app-json.md', import.meta.url);
const MARKER = '<!-- Written by `pnpm docs:reference`. Change the schema in packages/manifest. -->';

const [introduction] = (await readFile(DOCS_FILE, 'utf8')).split(MARKER);
await writeFile(DOCS_FILE, `${introduction ?? ''}${MARKER}\n\n${createManifestReference()}\n`);
