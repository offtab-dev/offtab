import { join } from 'node:path';
import { app } from 'electron';

const RESOURCES_DIR = join(import.meta.dirname, '../../resources');
const STARTER = 'starter';

/** The template for new apps. */
export const starterTemplate = (): string => {
  if (app.isPackaged) return join(process.resourcesPath, STARTER);
  return join(import.meta.dirname, '../../../../templates', STARTER);
};

/** An image that ships with Offtab. */
export const resourcePath = (file: string): string => join(RESOURCES_DIR, file);
