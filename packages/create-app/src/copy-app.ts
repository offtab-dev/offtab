import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import appSdk from '../../app-sdk/package.json' with { type: 'json' };
import nodeClient from '../../client-node/package.json' with { type: 'json' };

/** Apps in this repo use these from it, which a copy outside it can't. */
const VERSIONS = Object.fromEntries(
  [appSdk, nodeClient].map(({ name, version }) => [
    `"${name}": "workspace:*"`,
    `"${name}": "${version}"`,
  ]),
);

export const replaceIn = async (file: string, changes: Readonly<Record<string, string>>) => {
  let text = await readFile(file, 'utf8');
  for (const [from, to] of Object.entries(changes)) text = text.replaceAll(from, () => to);
  await writeFile(file, text);
};

/** Installed, or built from `src`, so the copy makes its own. */
const findNotCopied = (source: string): ReadonlySet<string> => {
  const built = ['ui', 'backend'].filter((folder) => existsSync(join(source, 'src', folder)));
  return new Set(['node_modules', ...built]);
};

const copyFiles = (source: string, folder: string): Promise<void> => {
  const notCopied = findNotCopied(source);
  return cp(source, folder, {
    recursive: true,
    filter: (path) => !notCopied.has(relative(source, path)),
  });
};

interface CopyOptions {
  /** The folder's name in the apps folder. */
  readonly name: string;
  readonly appsDirectory: string;
  /** Changes the copy before Offtab can find it. */
  readonly finish?: (folder: string) => Promise<void>;
}

/** Copies an app from this repo into the apps folder. Returns its new folder. */
export const copyApp = async (
  source: string,
  { name, appsDirectory, finish }: CopyOptions,
): Promise<string> => {
  const folder = join(appsDirectory, name);
  if (existsSync(folder)) throw new Error(`There's already a folder at ${folder}.`);

  await mkdir(appsDirectory, { recursive: true });
  // Offtab skips hidden folders when it looks for apps, so it can't find a half-made one.
  const unfinished = join(appsDirectory, `.${name}.offtab-new`);
  await rm(unfinished, { recursive: true, force: true });
  try {
    await copyFiles(source, unfinished);
    await finish?.(unfinished);
    await replaceIn(join(unfinished, 'package.json'), VERSIONS);
    await rename(unfinished, folder);
  } catch (error) {
    await rm(unfinished, { recursive: true, force: true });
    throw error;
  }
  return folder;
};
