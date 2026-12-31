import type { AppNode } from '../shared/node-status';

/** How old a version must be before Offtab installs it. Most malicious ones are found sooner. */
export const MIN_AGE_DAYS = 3;

/** Installing one app's packages, in a work folder with only its `dependencies` and lockfile. */
export interface PackageRun {
  readonly appName: string;
  readonly work: string;
  /** Runs the tool, and is what compiled packages are made for. */
  readonly node: AppNode;
  /** Whether packages may run their install scripts, which can do anything. */
  readonly canRunScripts: boolean;
}

/** npm or pnpm. */
export interface PackageTool {
  /** The lockfile it reads and writes. */
  readonly lockfile: string;
  /** Works out every version and writes the lockfile. It downloads no packages, and runs none. */
  readonly resolve: (run: PackageRun, args?: readonly string[]) => Promise<void>;
  /** Downloads exactly what's in the lockfile. */
  readonly download: (run: PackageRun) => Promise<void>;
  /** Every package in a lockfile, however deep. Refuses any that aren't from the registry. */
  readonly packagesIn: (lockfile: string) => readonly string[];
}
