import { spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ElectronApplication } from '@playwright/test';

const SAMPLE_TIMEOUT_MS = 15_000;
/** Enough for the main thread, which comes first. */
const MAX_SAMPLE_LINES = 200;

const print = (title: string, text: string): void => {
  process.stdout.write(`\n--- ${title} ---\n${text.trim()}\n`);
};

const readIfExists = (file: string): string => (existsSync(file) ? readFileSync(file, 'utf8') : '');

/** Keeps the errors the app prints, and its steps from `logQuitSteps`. Returns what reads them. */
export const collectErrors = ({ stderr }: ChildProcess): (() => string) => {
  const chunks: string[] = [];
  stderr?.on('data', (chunk: Buffer | string) => chunks.push(chunk.toString()));
  return () => chunks.join('');
};

/** Prints Offtab's log, its apps' logs and the errors it printed. */
export const printLogs = (homeDir: string, errors: string): void => {
  const logs = join(homeDir, '.offtab', 'logs');
  for (const file of ['main.log', ...globSync('apps/*.log', { cwd: logs })]) {
    print(file, readIfExists(join(logs, file)));
  }
  print('Errors', errors);
};

/** Prints what a stuck app is doing. Only macOS has a tool for this built in. */
export const printCallStacks = ({ pid }: ChildProcess): void => {
  if (process.platform !== 'darwin') return;
  const file = join(tmpdir(), `offtab-sample-${String(pid)}.txt`);
  spawnSync('sample', [String(pid), '1', '-file', file], { timeout: SAMPLE_TIMEOUT_MS });
  print('Call stacks', readIfExists(file).split('\n').slice(0, MAX_SAMPLE_LINES).join('\n'));
};

/** Makes the app print each step of quitting, to show where it stops. */
export const logQuitSteps = (app: ElectronApplication): Promise<void> =>
  app.evaluate(({ app: electronApp, BrowserWindow }) => {
    const note = (step: string) => () => {
      process.stderr.write(`[quit] ${step}\n`);
    };
    electronApp.on('before-quit', note('before-quit'));
    electronApp.on('will-quit', note('will-quit'));
    electronApp.on('quit', note('quit'));
    for (const window of BrowserWindow.getAllWindows()) {
      window.on('close', note('window close'));
      window.on('closed', note('window closed'));
    }
  });
