import { createRequire } from 'node:module';
import { join } from 'node:path';
import { app } from 'electron';

/** Offtab's own pnpm, as a file for Node to run. */
export const pnpmFile = (): string => {
  if (app.isPackaged) return join(process.resourcesPath, 'pnpm/bin/pnpm.cjs');
  return join(createRequire(import.meta.url).resolve('pnpm'), '../bin/pnpm.cjs');
};
