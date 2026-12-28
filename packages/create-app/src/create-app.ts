import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';

const TEMPLATE = join(import.meta.dirname, '../../../templates/starter');
/** Built or installed, so a new app makes its own. */
const NOT_COPIED = new Set(['node_modules', 'ui', 'backend']);

/** Such as "Rain check" for `rain-check`. */
const displayNameFor = (name: string): string => {
  const words = name.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const checkName = (name: string): void => {
  const result = manifestSchema.shape.name.safeParse(name);
  if (result.success) return;
  const [issue] = result.error.issues;
  throw new Error(`The name "${name}" ${issue?.message ?? "can't be used"}.`);
};

const replaceIn = async (file: string, changes: Readonly<Record<string, string>>) => {
  let text = await readFile(file, 'utf8');
  for (const [from, to] of Object.entries(changes)) text = text.replaceAll(from, () => to);
  await writeFile(file, text);
};

/** Copies the starter template into the apps folder, with the app's name. Returns its folder. */
export const createApp = async (name: string, appsDirectory: string): Promise<string> => {
  checkName(name);
  const folder = join(appsDirectory, name);
  if (existsSync(folder)) throw new Error(`There's already a folder at ${folder}.`);

  await mkdir(appsDirectory, { recursive: true });
  await cp(TEMPLATE, folder, {
    recursive: true,
    filter: (source) => !NOT_COPIED.has(relative(TEMPLATE, source)),
  });
  const names = { '"starter"': `"${name}"`, '"Starter"': `"${displayNameFor(name)}"` };
  await replaceIn(join(folder, 'app.json'), names);
  await replaceIn(join(folder, 'package.json'), names);
  await replaceIn(join(folder, 'README.md'), { '# Starter': `# ${displayNameFor(name)}` });
  return folder;
};
