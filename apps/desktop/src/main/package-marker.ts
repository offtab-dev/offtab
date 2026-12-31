import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { z } from 'zod';
import type { AppNode } from '../shared/node-status';
import { listFiles } from './file-stamp';
import { readIfExists, readJsonFile } from './json-file';

const MARKER = '.installed-by-offtab';
/** Where npm and pnpm list what they put in `node_modules`. */
const TOOL_LISTS = ['.package-lock.json', '.modules.yaml'];

const markerSchema = z.object({
  /** A hash of the app's `dependencies` and lockfile. */
  wanted: z.string(),
  /** A hash of what was installed. */
  installed: z.string(),
  node: z.string(),
  couldRunScripts: z.boolean(),
});

/** Marks a `node_modules` as Offtab's, and says what it was made from. */
export type PackageMarker = z.infer<typeof markerSchema>;

export const hashOf = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Nodes with the same kind can load the same compiled packages. */
export const kindOfNode = ({ source, version }: AppNode): string =>
  source === 'built-in'
    ? `built-in ${process.versions.modules}`
    : `node ${version.split('.')[0] ?? version}`;

const hashInstalled = async (modules: string): Promise<string> => {
  const lists = TOOL_LISTS.map((file) => readIfExists(join(modules, file)));
  return hashOf(await Promise.all(lists));
};

export const writeMarker = async (
  modules: string,
  marker: Omit<PackageMarker, 'installed'>,
): Promise<void> => {
  const installed = await hashInstalled(modules);
  await writeFile(join(modules, MARKER), JSON.stringify({ ...marker, installed }));
};

/** `undefined` if the user made the folder, or has run npm or pnpm in it since Offtab made it. */
export const readMarker = async (modules: string): Promise<PackageMarker | undefined> => {
  const marker = await readJsonFile(join(modules, MARKER), markerSchema.optional(), undefined);
  if (marker?.installed !== (await hashInstalled(modules))) return undefined;
  return marker;
};

/** Offtab mustn't replace these packages. */
export const isMadeByUser = async (modules: string): Promise<boolean> =>
  existsSync(modules) && (await readMarker(modules)) === undefined;

export const hasCompiledPackages = async (modules: string): Promise<boolean> =>
  ((await listFiles(modules)) ?? []).some(
    (path) => path.endsWith('.node') || basename(path) === 'binding.gyp',
  );
