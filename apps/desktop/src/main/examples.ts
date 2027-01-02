import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseManifest } from '@offtab/manifest/parse-manifest';
import { OfftabError } from '../shared/errors';
import { EXAMPLE_NAMES } from '../shared/examples';
import type { Example, ExampleName } from '../shared/examples';

const readExample = async (folder: string, name: ExampleName): Promise<Example> => {
  const result = parseManifest(await readFile(join(folder, name, 'app.json'), 'utf8'));
  if (!result.ok) throw new Error(`${name}: ${result.problems.join(', ')}`);
  const { displayName, description, color, ui } = result.manifest;
  const icon = ui?.pages[0]?.icon ?? null;
  return { name, displayName, description, icon, color: color ?? null };
};

/** The examples that ship with Offtab. `folder` has a folder for each. */
export const listExamples = async (folder: string): Promise<Example[]> => {
  try {
    return await Promise.all(EXAMPLE_NAMES.map((name) => readExample(folder, name)));
  } catch (cause) {
    throw new OfftabError('EXAMPLES_UNAVAILABLE', "Offtab can't read its examples.", { cause });
  }
};
