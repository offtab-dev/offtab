import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import appSdk from '../../app-sdk/package.json' with { type: 'json' };
import nodeClient from '../../client-node/package.json' with { type: 'json' };

const TEMPLATE = join(import.meta.dirname, '../../../templates/starter');
/** Built or installed, so a new app makes its own. */
const NOT_COPIED = new Set(['node_modules', 'ui', 'backend']);
/** The template uses these from this repo, which an app outside it can't. */
const VERSIONS = Object.fromEntries(
  [appSdk, nodeClient].map(({ name, version }) => [
    `"${name}": "workspace:*"`,
    `"${name}": "${version}"`,
  ]),
);

interface NewAppOptions {
  /** The name people see. Without one, it comes from the app's name. */
  readonly displayName?: string;
  /** The starter template's folder. */
  readonly template?: string;
}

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

const copyTemplate = (template: string, folder: string): Promise<void> =>
  cp(template, folder, {
    recursive: true,
    filter: (source) => !NOT_COPIED.has(relative(template, source)),
  });

const fillIn = async (folder: string, name: string, displayName: string): Promise<void> => {
  const names = { '"starter"': JSON.stringify(name), '"Starter"': JSON.stringify(displayName) };
  await replaceIn(join(folder, 'app.json'), names);
  await replaceIn(join(folder, 'package.json'), { ...names, ...VERSIONS });
  await replaceIn(join(folder, 'README.md'), { '# Starter': `# ${displayName}` });
};

/** Copies the starter template into the apps folder, with the app's name. Returns its folder. */
export const createApp = async (
  name: string,
  appsDirectory: string,
  { displayName = displayNameFor(name), template = TEMPLATE }: NewAppOptions = {},
): Promise<string> => {
  checkName(name);
  const folder = join(appsDirectory, name);
  if (existsSync(folder)) throw new Error(`There's already a folder at ${folder}.`);

  await mkdir(appsDirectory, { recursive: true });
  // Offtab skips hidden folders when it looks for apps, so it can't find a half-made one.
  const unfinished = join(appsDirectory, `.${name}.offtab-new`);
  await rm(unfinished, { recursive: true, force: true });
  try {
    await copyTemplate(template, unfinished);
    await fillIn(unfinished, name, displayName);
    await rename(unfinished, folder);
  } catch (error) {
    await rm(unfinished, { recursive: true, force: true });
    throw error;
  }
  return folder;
};
