import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createApp } from './create-app.ts';
import { installPackages } from './install-packages.ts';

const USAGE = 'Usage: pnpm new-app <name> [--to <folder>]';
const OFFTAB_CONFIG = join(homedir(), '.offtab', 'config.json');

/** The apps folder that was chosen in Offtab. */
const findAppsDirectory = async (): Promise<string> => {
  const text = await readFile(OFFTAB_CONFIG, 'utf8').catch(() => '{}');
  const { appsDirectory } = JSON.parse(text) as { readonly appsDirectory?: string };
  if (appsDirectory !== undefined) return appsDirectory;
  throw new Error('Choose an apps folder in Offtab first, or add --to and a folder.');
};

const newApp = async (): Promise<void> => {
  const { values, positionals } = parseArgs({
    options: { to: { type: 'string' } },
    allowPositionals: true,
  });
  const [name] = positionals;
  if (name === undefined || positionals.length > 1) throw new Error(USAGE);

  const appsDirectory = values.to === undefined ? await findAppsDirectory() : resolve(values.to);
  const folder = await createApp(name, appsDirectory);
  await installPackages(folder);
  process.stdout.write(`\nMade ${folder}\nTurn it on in Manage apps.\n`);
};

try {
  await newApp();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
