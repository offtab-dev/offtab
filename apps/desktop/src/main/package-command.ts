import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { readLogTail } from './app-log-reader';
import type { CommandRunner } from './command-runner';
import { nodeEnvironment } from './computer-node';
import { explainFailure } from './package-failures';
import type { PackageRun } from './package-tool';

/** Compiling a package can take minutes. */
const TIMEOUT_MS = 600_000;
/** npm and pnpm would read the user's own settings from these, such as another registry. */
const NPM_SETTING = /^p?npm_config_/i;

/** So that turning on an app without the internet fails soon. */
const NETWORK_OPTIONS = ['--fetch-retry-mintimeout=1000', '--fetch-retry-maxtimeout=5000'];

export interface PackageCommandDeps {
  readonly commands: Pick<CommandRunner, 'run'>;
  readonly logFileOf: (appName: string) => string;
  /** The PATH for install scripts. */
  readonly getProgramPath: () => Promise<string>;
  readonly npmUrl: string;
}

interface PackageCommand {
  readonly label: string;
  /** The tool's JavaScript file. */
  readonly file: string;
  readonly args: readonly string[];
  readonly env?: Readonly<Record<string, string>>;
}

export type RunPackageCommand = (run: PackageRun, command: PackageCommand) => Promise<void>;

/** With no user settings, and the tool's own files in the work folder, so apps share nothing. */
const environmentIn = (work: string): Readonly<Record<string, string | undefined>> => {
  const theirs = Object.keys(process.env).filter((name) => NPM_SETTING.test(name));
  const home = join(work, 'home');
  return {
    ...Object.fromEntries(theirs.map((name) => [name, undefined])),
    NPM_CONFIG_GLOBALCONFIG: join(home, 'global-npmrc'),
    NPM_CONFIG_USERCONFIG: join(home, 'user-npmrc'),
    NPM_CONFIG_CACHE: join(home, 'npm-cache'),
    XDG_CONFIG_HOME: home,
    XDG_STATE_HOME: home,
  };
};

/** Makes a function that runs npm or pnpm for an app, with its output in the app's log. */
export const createPackageCommand =
  ({ commands, logFileOf, getProgramPath, npmUrl }: PackageCommandDeps): RunPackageCommand =>
  async ({ appName, work, node }, { label, file, args, env }) => {
    await mkdir(join(work, 'home'), { recursive: true });
    const description = args.join(' ');
    const programPath = await getProgramPath();
    const result = await commands.run({
      appName,
      label,
      description,
      program: node.path,
      args: [file, ...args, `--registry=${npmUrl}`, ...NETWORK_OPTIONS],
      cwd: work,
      timeoutMs: TIMEOUT_MS,
      env: { ...environmentIn(work), PATH: programPath, ...nodeEnvironment(node), ...env },
    });
    if (result.outcome === 'ok') return;
    const { text } = await readLogTail(logFileOf(appName), null);
    const output = text?.slice(text.lastIndexOf(description)) ?? '';
    throw explainFailure(appName, output);
  };
