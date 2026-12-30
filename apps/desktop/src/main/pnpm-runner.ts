import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { OfftabError } from '../shared/errors';
import { readLogTail } from './app-log-reader';
import type { CommandRunner } from './command-runner';

/** The npm registry. */
export const NPM_URL = 'https://registry.npmjs.org';
/** How old a version must be before Offtab installs it. Most malicious ones are found sooner. */
const MIN_AGE_DAYS = 3;
const TIMEOUT_MS = 300_000;
const MINUTES_PER_DAY = 1440;
const LABEL = 'pnpm';

/** pnpm would read the user's own settings from these, such as another registry. */
const NPM_SETTING = /^p?npm_config_/i;
interface Failure {
  readonly pattern: RegExp;
  readonly code: string;
  readonly explain: (match: RegExpExecArray) => string;
}

const FAILURES: readonly Failure[] = [
  {
    pattern: /Version (\S+) .*of (\S+) does not meet the minimumReleaseAge/,
    code: 'PACKAGE_TOO_NEW',
    explain: ([, version = '', name = '']) =>
      `${name} ${version} is less than ${String(MIN_AGE_DAYS)} days old, so Offtab didn't download it.`,
  },
  {
    // The package is there, but every version is too new.
    pattern: /No matching version found for (\S+)@latest/,
    code: 'PACKAGE_TOO_NEW',
    explain: ([, name = '']) =>
      `${name} has no version that's at least ${String(MIN_AGE_DAYS)} days old, so Offtab didn't download it.`,
  },
  {
    pattern: /ERR_PNPM_EXOTIC_SUBDEP\s+Exotic dependency "([^"]+)"/,
    code: 'PACKAGE_NOT_FROM_REGISTRY',
    explain: ([, name = '']) =>
      `${name} doesn't come from the npm registry, so Offtab didn't install it.`,
  },
  {
    pattern: /ERR_PNPM_(?:FETCH_404|NO_MATCHING_VERSION)/,
    code: 'PACKAGE_NOT_FOUND',
    explain: () => "A package or version isn't on the npm registry.",
  },
];

export interface PnpmDeps {
  readonly commands: Pick<CommandRunner, 'run'>;
  readonly logFileOf: (appName: string) => string;
  /** pnpm's `pnpm.cjs`. */
  readonly pnpmFile: string;
  /** Electron, which runs pnpm so that nobody needs Node. */
  readonly electronPath: string;
  readonly npmUrl: string;
}

/** Runs pnpm in a work folder, for the app it's for. */
export type RunPnpm = (appName: string, work: string, args: readonly string[]) => Promise<void>;

/** With no user settings, and everything pnpm keeps in the work folder, so apps share nothing. */
const environmentIn = (work: string): Readonly<Record<string, string | undefined>> => {
  const theirs = Object.keys(process.env).filter((name) => NPM_SETTING.test(name));
  const home = join(work, 'home');
  return {
    ...Object.fromEntries(theirs.map((name) => [name, undefined])),
    ELECTRON_RUN_AS_NODE: '1',
    NPM_CONFIG_GLOBALCONFIG: join(home, 'global-npmrc'),
    HOME: home,
    USERPROFILE: home,
    APPDATA: home,
    LOCALAPPDATA: home,
    XDG_CACHE_HOME: home,
    XDG_CONFIG_HOME: home,
    XDG_DATA_HOME: home,
    XDG_STATE_HOME: home,
  };
};

const SETTINGS = {
  packages: ['.'],
  minimumReleaseAge: MIN_AGE_DAYS * MINUTES_PER_DAY,
  blockExoticSubdeps: true,
  // Links would break when `node_modules` moves into the app.
  nodeLinker: 'hoisted',
  // The other ways need a program for each system, which the installers leave out.
  packageImportMethod: 'hardlink',
  storeDir: 'home/store',
  cacheDir: 'home/cache',
  managePackageManagerVersions: false,
  updateNotifier: false,
};

/** pnpm ignores `registry` in its settings file. */
const optionsFor = (npmUrl: string): readonly string[] => [
  `--registry=${npmUrl}`,
  '--ignore-scripts',
  '--ignore-pnpmfile',
  '--reporter=append-only',
];

const explainFailure = (appName: string, output: string): OfftabError => {
  for (const { pattern, code, explain } of FAILURES) {
    const match = pattern.exec(output);
    if (match) return new OfftabError(code, explain(match));
  }
  return new OfftabError(
    'NPM_PACKAGES_FAILED',
    `The packages couldn't be installed. See ~/.offtab/logs/apps/${appName}.log.`,
  );
};

/** Makes a function that runs Offtab's own pnpm. */
export const createPnpmRunner =
  ({ commands, logFileOf, pnpmFile, electronPath, npmUrl }: PnpmDeps): RunPnpm =>
  async (appName, work, args) => {
    await mkdir(join(work, 'home'), { recursive: true });
    // pnpm reads YAML, which JSON is part of.
    await writeFile(join(work, 'pnpm-workspace.yaml'), JSON.stringify(SETTINGS));
    const result = await commands.run({
      appName,
      label: LABEL,
      description: args.join(' '),
      program: electronPath,
      args: [pnpmFile, ...args, ...optionsFor(npmUrl)],
      cwd: work,
      timeoutMs: TIMEOUT_MS,
      env: environmentIn(work),
    });
    if (result.outcome === 'ok') return;
    const { text } = await readLogTail(logFileOf(appName), null);
    const output = text?.slice(text.lastIndexOf(args.join(' '))) ?? '';
    throw explainFailure(appName, output);
  };
