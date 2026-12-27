import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import pythonClient from '@offtab/client-py/offtab.py?raw';
import nodeCalls from 'offtab/call-offtab.mts?raw';
import nodeClient from 'offtab/offtab.mts?raw';
import nodeRegister from 'offtab/register.mts?raw';
import { DATA_DIR } from './data-folder';

const CLIENTS_DIR = join(DATA_DIR, 'lib');

/** What lets apps' programs import `offtab` without installing it. */
export interface ClientFiles {
  /** For Node's `--import`. `NODE_PATH` would only work with `require`. */
  readonly nodeRegisterUrl: string;
  /** For `PYTHONPATH`. */
  readonly pythonFolder: string;
}

/** Writes the clients at every start, so they always match this version of Offtab. */
export const writeClientFiles = async (folder: string = CLIENTS_DIR): Promise<ClientFiles> => {
  const nodeFolder = join(folder, 'node');
  const pythonFolder = join(folder, 'python');
  const register = join(nodeFolder, 'register.mts');
  await mkdir(nodeFolder, { recursive: true });
  await mkdir(join(pythonFolder, 'offtab'), { recursive: true });
  await writeFile(join(nodeFolder, 'offtab.mts'), nodeClient);
  await writeFile(join(nodeFolder, 'call-offtab.mts'), nodeCalls);
  await writeFile(register, nodeRegister);
  await writeFile(join(pythonFolder, 'offtab', '__init__.py'), pythonClient);
  return { nodeRegisterUrl: pathToFileURL(register).href, pythonFolder };
};
