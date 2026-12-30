import { cp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { readStarted } from './backends/started';

export const MANIFEST = {
  name: 'hello',
  version: '1.0.0',
  displayName: 'Hello',
  description: 'Says hello.',
  backend: { entryPoint: 'server.ts' },
};

/** An app called Hello, whose backend writes down its processes. */
export interface BackendApp {
  readonly dataFolder: string;
  /** Waits for a backend that isn't `oldPid`, and gives its processes. */
  readonly waitForStart: (oldPid?: number) => Promise<readonly [number, number]>;
}

export const addBackendApp = async (homeDir: string): Promise<BackendApp> => {
  const folder = join(homeDir, 'offtab-apps', 'hello');
  const dataFolder = join(homeDir, '.offtab', 'data', 'hello');
  await mkdir(folder);
  await cp(join(import.meta.dirname, 'backends'), folder, { recursive: true });
  await writeFile(join(folder, 'app.json'), JSON.stringify(MANIFEST));
  return {
    dataFolder,
    waitForStart: async (oldPid) => {
      // Also tries again when the file isn't there yet, or is only half written.
      await expect(async () => {
        expect((await readStarted(dataFolder)).pids[0]).not.toBe(oldPid);
      }).toPass({ timeout: 15_000 });
      return (await readStarted(dataFolder)).pids;
    },
  };
};

export const turnOnBackendApp = async (window: Page): Promise<void> => {
  await window.getByRole('switch', { name: 'Enable Hello' }).click();
  await expect(window.getByRole('dialog')).toContainText('Run a program in the background');
  await window.getByRole('button', { name: 'Turn on' }).click();
};
