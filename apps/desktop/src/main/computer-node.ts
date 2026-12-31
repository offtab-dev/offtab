import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { AppNode, NodeStatus } from '../shared/node-status';
import type { Logger } from './logger';
import { findNvmNode, probeNode } from './node-probe';

type Source = Exclude<AppNode['source'], 'built-in'>;

interface Candidate {
  readonly source: Source;
  /** A path, or a command to look for on the PATH. */
  readonly find: () => Promise<string | undefined>;
}

const inHome = (...names: readonly string[]): string => join(homedir(), ...names);

/** A terminal's `NVM_DIR` says where nvm is. These are its usual places. */
const nvmFile = (): string | undefined => {
  const { NVM_DIR } = process.env;
  const folders = NVM_DIR ? [NVM_DIR] : [inHome('.nvm'), inHome('.config', 'nvm')];
  return folders.map((folder) => join(folder, 'nvm.sh')).find((file) => existsSync(file));
};

const askNvm = async (): Promise<string | undefined> => {
  const file = nvmFile();
  // nvm for Windows is another program, which puts its Node on the PATH.
  if (process.platform === 'win32' || file === undefined) return undefined;
  return findNvmNode(file);
};

/** Where Node often is. An Offtab that's opened from the desktop may not have these on its PATH. */
const usualPlaces = (): readonly string[] => {
  if (process.platform === 'win32') {
    return [join(process.env.ProgramFiles ?? String.raw`C:\Program Files`, 'nodejs', 'node.exe')];
  }
  return [
    inHome('.local', 'share', 'mise', 'shims', 'node'),
    inHome('.volta', 'bin', 'node'),
    inHome('.asdf', 'shims', 'node'),
    inHome('.local', 'share', 'fnm', 'aliases', 'default', 'bin', 'node'),
    inHome('Library', 'Application Support', 'fnm', 'aliases', 'default', 'bin', 'node'),
    '/opt/homebrew/bin/node',
    '/usr/local/bin/node',
  ];
};

const candidates = (): readonly Candidate[] => [
  { source: 'nvm', find: askNvm },
  ...['node', ...usualPlaces()].map((program) => ({
    source: 'computer' as const,
    find: () => Promise.resolve(program),
  })),
];

/** The one inside Electron, which every computer with Offtab has. */
export const builtInNode = (): AppNode => ({
  path: process.execPath,
  version: process.versions.node,
  source: 'built-in',
});

/** The first Node on the computer that can run a backend, or the built-in one. */
export const findAppNode = async (
  logger: Pick<Logger, 'info'>,
  places: readonly Candidate[] = candidates(),
  probe: typeof probeNode = probeNode,
): Promise<Pick<NodeStatus, 'node' | 'unusableVersion'>> => {
  let unusableVersion: string | null = null;
  for (const { source, find } of places) {
    const program = await find();
    const node = program === undefined ? undefined : await probe(program);
    if (!node) continue;
    const { path, version } = node;
    if (node.runsTypeScript) return { node: { path, version, source }, unusableVersion: null };
    logger.info("Offtab can't use this Node: it doesn't run TypeScript", node);
    unusableVersion ??= version;
  }
  return { node: builtInNode(), unusableVersion };
};

/** What it needs in its environment. Electron only acts as Node when it's told to. */
export const nodeEnvironment = ({ source }: AppNode): Readonly<Record<string, string>> =>
  source === 'built-in' ? { ELECTRON_RUN_AS_NODE: '1' } : {};

/** Such as `Node 24.14.0 from nvm`. */
export const describeNode = ({ path, version, source }: AppNode): string => {
  if (source === 'built-in') return `Offtab's own Node ${version}`;
  return source === 'nvm' ? `Node ${version} from nvm` : `Node ${version} at ${path}`;
};
