import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const PACKAGES = join(import.meta.dirname, '../..');
/** Folders of the packages to use from this source, as npm may not have their newest version yet. */
const PACKED = ['app-sdk', 'client-node'];
const INDENT = 2;
const isWindows = process.platform === 'win32';

interface PackageFile {
  readonly name: string;
  readonly version: string;
  readonly devDependencies?: Readonly<Record<string, string>>;
}

const readPackage = async (folder: string): Promise<PackageFile> =>
  JSON.parse(await readFile(join(folder, 'package.json'), 'utf8')) as PackageFile;

const run = (command: string, args: readonly string[], cwd: string): void => {
  // Windows runs these through a shell, which splits paths at spaces.
  const safeArgs = isWindows ? args.map((arg) => `"${arg}"`) : args;
  const { status } = spawnSync(command, safeArgs, { cwd, stdio: 'inherit', shell: isWindows });
  if (status !== 0) throw new Error(`"${[command, ...args].join(' ')}" failed in ${cwd}.`);
};

/** Packs a package into the app's `packages` folder. Returns its name and where it is. */
const pack = async (folder: string, app: string): Promise<readonly [string, string]> => {
  run('pnpm', ['pack', '--pack-destination', join(app, 'packages')], folder);
  const { name, version } = await readPackage(folder);
  const file = `${name.replace('@', '').replace('/', '-')}-${version}.tgz`;
  return [name, `file:packages/${file}`];
};

/** Installs a new app's packages, which its types come from. Offtab builds the app without them. */
export const installPackages = async (app: string): Promise<void> => {
  await mkdir(join(app, 'packages'));
  const packed: (readonly [string, string])[] = [];
  for (const folder of PACKED) packed.push(await pack(join(PACKAGES, folder), app));

  const file = await readPackage(app);
  const devDependencies = { ...file.devDependencies, ...Object.fromEntries(packed) };
  const text = JSON.stringify({ ...file, devDependencies }, null, INDENT);
  await writeFile(join(app, 'package.json'), `${text}\n`);
  run('npm', ['install', '--no-audit', '--no-fund'], app);
};
