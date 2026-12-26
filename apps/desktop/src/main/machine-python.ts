import { OfftabError } from '../shared/errors';
import { probePython } from './python-probe';
import type { Python, PythonCommand } from './python-probe';

const MIN_MAJOR = 3;
const MIN_MINOR = 10;
const MIN_VERSION = `${String(MIN_MAJOR)}.${String(MIN_MINOR)}`;

const COMMANDS: readonly PythonCommand[] = [['python3'], ['python']];
const WINDOWS_COMMANDS: readonly PythonCommand[] = [...COMMANDS, ['py', '-3']];
/** Apps opened from Finder don't have Homebrew's or python.org's folder on their PATH. */
const MAC_COMMANDS: readonly PythonCommand[] = [
  ...COMMANDS,
  ['/opt/homebrew/bin/python3'],
  ['/usr/local/bin/python3'],
];

const commandsFor = (platform: NodeJS.Platform): readonly PythonCommand[] => {
  if (platform === 'win32') return WINDOWS_COMMANDS;
  return platform === 'darwin' ? MAC_COMMANDS : COMMANDS;
};

export const isSupported = ({ version: [major, minor] }: Python): boolean =>
  major === MIN_MAJOR && minor >= MIN_MINOR;

/** The first supported Python on the computer. Later commands only run if earlier ones won't do. */
export const findPython = async (
  commands: readonly PythonCommand[] = commandsFor(process.platform),
  probe: typeof probePython = probePython,
): Promise<Python> => {
  let unsupported: Python | undefined;
  for (const command of commands) {
    const python = await probe(command);
    if (python && isSupported(python)) return python;
    unsupported ??= python;
  }

  const advice = `Install Python ${MIN_VERSION} or newer, then try again.`;
  if (!unsupported) {
    throw new OfftabError('PYTHON_MISSING', `This app needs Python. ${advice}`);
  }
  const found = unsupported.version.join('.');
  throw new OfftabError('PYTHON_TOO_OLD', `Python ${found} is too old for this app. ${advice}`);
};

/** Looks for Python when it's first needed, then remembers it. Looks again if there was none. */
export const createPythonFinder = (find: () => Promise<Python> = findPython) => {
  let found: Promise<Python> | undefined;
  return async (): Promise<Python> => {
    const search = (found ??= find());
    try {
      return await search;
    } catch (error) {
      if (found === search) found = undefined;
      throw error;
    }
  };
};
