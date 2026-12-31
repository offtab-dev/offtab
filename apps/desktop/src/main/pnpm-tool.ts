import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { packagesInPnpmLockfile } from './npm-lockfile';
import { PNPM_LOCKFILE } from './npm-project';
import type { RunPackageCommand } from './package-command';
import { MIN_AGE_DAYS } from './package-tool';
import type { PackageRun, PackageTool } from './package-tool';

const MINUTES_PER_DAY = 1440;
/** pnpm won't change a lockfile on a CI server unless it's told to. */
export const RESOLVE_AGAIN = ['install', '--no-frozen-lockfile'];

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

/** Without these, packages would be compiled for ordinary Node, which Electron can't load. */
const FOR_ELECTRON = {
  npm_config_runtime: 'electron',
  npm_config_target: process.versions.electron,
  npm_config_disturl: 'https://electronjs.org/headers',
};

/** The pnpm that comes with Offtab, so that nobody needs npm. `pnpmFile` is its `pnpm.cjs`. */
export const createPnpm = (runCommand: RunPackageCommand, pnpmFile: string): PackageTool => {
  const runPnpm = async (run: PackageRun, args: readonly string[]): Promise<void> => {
    const settings = { ...SETTINGS, dangerouslyAllowAllBuilds: run.canRunScripts };
    // pnpm reads YAML, which JSON is part of.
    await writeFile(join(run.work, 'pnpm-workspace.yaml'), JSON.stringify(settings));
    await runCommand(run, {
      label: 'pnpm',
      file: pnpmFile,
      args: [...args, '--ignore-pnpmfile', '--reporter=append-only'],
      env: run.node.source === 'built-in' ? FOR_ELECTRON : {},
    });
  };

  return {
    lockfile: PNPM_LOCKFILE,
    resolve: (run, args = RESOLVE_AGAIN) =>
      runPnpm(run, [...args, '--lockfile-only', '--ignore-scripts']),
    download: (run) => {
      const scripts = run.canRunScripts ? [] : ['--ignore-scripts'];
      return runPnpm(run, ['install', '--frozen-lockfile', ...scripts]);
    },
    packagesIn: packagesInPnpmLockfile,
  };
};
