import { spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ElectronApplication } from '@playwright/test';

// cspell:ignore imagename pgid

const COMMAND_TIMEOUT_MS = 15_000;
const MAX_LINE_LENGTH = 160;
/** Enough for the main thread, which comes first. */
const MAX_SAMPLE_LINES = 200;

const print = (title: string, text: string): void => {
  process.stdout.write(`\n--- ${title} ---\n${text.trim()}\n`);
};

const outputOf = (command: string, args: readonly string[]): string => {
  const { stdout, stderr, error } = spawnSync(command, args, {
    encoding: 'utf8',
    timeout: COMMAND_TIMEOUT_MS,
    windowsHide: true,
  });
  return error ? String(error) : stdout + stderr;
};

const readIfExists = (file: string): string => (existsSync(file) ? readFileSync(file, 'utf8') : '');

/** Keeps the errors the app prints, and its steps from `logQuitSteps`. Returns what reads them. */
export const collectErrors = ({ stderr }: ChildProcess): (() => string) => {
  const chunks: string[] = [];
  stderr?.on('data', (chunk: Buffer | string) => chunks.push(chunk.toString()));
  return () => chunks.join('');
};

export const printErrors = (errors: string): void => {
  print('Errors', errors);
};

export const printLog = (homeDir: string): void => {
  print('main.log', readIfExists(join(homeDir, '.offtab', 'logs', 'main.log')));
};

/** Prints the app's processes. On Windows that includes window titles, such as an error box's. */
export const printProcesses = ({ pid }: ChildProcess): void => {
  if (process.platform === 'win32') {
    print(
      'Processes',
      outputOf('tasklist', ['/v', '/fo', 'csv', '/fi', 'imagename eq electron.exe']),
    );
    return;
  }
  const lines = outputOf('ps', ['-axo', 'pgid,pid,ppid,stat,command']).split('\n');
  const ownLines = lines.filter((line) => line.trim().startsWith(`${String(pid)} `));
  print('Processes', ownLines.map((line) => line.slice(0, MAX_LINE_LENGTH)).join('\n'));
};

/** Prints what a stuck app is doing. Only macOS has a tool for this built in. */
export const printCallStacks = ({ pid }: ChildProcess): void => {
  if (process.platform !== 'darwin') return;
  const file = join(tmpdir(), `offtab-sample-${String(pid)}.txt`);
  const output = outputOf('sample', [String(pid), '1', '-file', file]);
  const sample = readIfExists(file) || output;
  print('Call stacks', sample.split('\n').slice(0, MAX_SAMPLE_LINES).join('\n'));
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
