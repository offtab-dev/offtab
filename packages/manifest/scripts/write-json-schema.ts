import { mkdir, writeFile } from 'node:fs/promises';
import { createJsonSchema } from '../src/json-schema.ts';

const INDENT = 2;
const outputFolder = new URL('../dist/', import.meta.url);

await mkdir(outputFolder, { recursive: true });
await writeFile(
  new URL('app.schema.json', outputFolder),
  `${JSON.stringify(createJsonSchema(), null, INDENT)}\n`,
);
