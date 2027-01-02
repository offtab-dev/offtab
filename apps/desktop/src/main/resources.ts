import { join } from 'node:path';
import { app } from 'electron';

const RESOURCES_DIR = join(import.meta.dirname, '../../resources');
const STARTER = 'starter';
const EXAMPLES = 'examples';

/** The template for new apps. */
export const starterTemplate = (): string => {
  if (app.isPackaged) return join(process.resourcesPath, STARTER);
  return join(import.meta.dirname, '../../../../templates', STARTER);
};

/** The folder with the example apps. */
export const examplesFolder = (): string => {
  if (app.isPackaged) return join(process.resourcesPath, EXAMPLES);
  return join(import.meta.dirname, '../../../..', EXAMPLES);
};

/** The pnpm that ships with Offtab. */
export const pnpmFile = (): string => {
  const folder = app.isPackaged
    ? process.resourcesPath
    : join(import.meta.dirname, '../../node_modules');
  return join(folder, 'pnpm', 'bin', 'pnpm.cjs');
};

/** An image that ships with Offtab. */
export const resourcePath = (file: string): string => join(RESOURCES_DIR, file);
