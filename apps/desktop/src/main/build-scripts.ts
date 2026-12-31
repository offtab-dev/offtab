import { dirname, join, resolve } from 'node:path';
import type { BuildOptions, Metafile, OutputFile, Plugin } from 'esbuild';
import { SHARED_MODULES } from '../shared/shared-modules';
import type { CheckPath } from './build-path-check';
import type { OutputPlan } from './build-plan';
import { leaveOutCompiled } from './compiled-packages';
import type { Esbuild } from './esbuild-program';

const SHARED_NAMESPACE = 'offtab-shared';
const IMAGES = ['.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif'];
const FONTS = ['.woff', '.woff2', '.ttf', '.otf'];

/** Images and fonts that an app imports, all handled the same way. */
export const assetLoaders = (loader: 'dataurl' | 'file'): NonNullable<BuildOptions['loader']> =>
  Object.fromEntries([...IMAGES, ...FONTS].map((type) => [type, loader]));

export interface BuildDeps {
  readonly esbuild: Esbuild;
  readonly checkPath: CheckPath;
  /** The app's folder, with no links in its path. */
  readonly folder: string;
}

export interface BuiltScripts {
  readonly files: readonly OutputFile[];
  /** The app's own files and its packages' that went in. The ones imported first come first. */
  readonly sources: readonly string[];
}

/** Checks every file before esbuild reads it. Goes before other plugins. */
export const checkFiles = (checkPath: CheckPath): Plugin => ({
  name: 'offtab-check-files',
  setup: (build) => {
    build.onLoad({ filter: /.*/, namespace: 'file' }, async ({ path }) => {
      await checkPath(path);
      return undefined;
    });
  },
});

const isShared = (path: string): boolean => SHARED_MODULES.some((name) => name === path);

/** Leaves out what Offtab provides. Browsers can't `require`, so older packages get an `import`. */
const useSharedModules: Plugin = {
  name: 'offtab-shared-modules',
  setup: (build) => {
    build.onResolve({ filter: /^[^./]/ }, ({ path, kind }) => {
      if (!isShared(path)) return undefined;
      if (kind === 'require-call') return { path, namespace: SHARED_NAMESPACE };
      return { path, external: true };
    });
    build.onLoad({ filter: /.*/, namespace: SHARED_NAMESPACE }, ({ path }) => ({
      contents: `export * from '${path}';\nexport { default } from '${path}';`,
    }));
  },
};

/** Stylesheets are built afterwards, because Tailwind needs to know what's in the scripts. */
const leaveOutStyles: Plugin = {
  name: 'offtab-leave-out-styles',
  setup: (build) => {
    build.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
  },
};

const sourcesIn = (folder: string, { inputs, outputs }: Metafile): readonly string[] => {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const visit = (path: string): void => {
    const input = inputs[path];
    if (!input || seen.has(path)) return;
    seen.add(path);
    for (const { path: imported } of input.imports) visit(imported);
    if (!path.startsWith(`${SHARED_NAMESPACE}:`)) ordered.push(resolve(folder, path));
  };
  for (const { entryPoint } of Object.values(outputs)) {
    if (entryPoint !== undefined) visit(entryPoint);
  }
  return ordered;
};

const optionsFor = ({ name, entries }: OutputPlan, folder: string) =>
  ({
    absWorkingDir: folder,
    entryPoints: { ...entries },
    outdir: join(folder, name),
    bundle: true,
    format: 'esm',
    logLevel: 'silent',
    metafile: true,
    write: false,
  }) as const;

/** Builds an app's pages. Code that several pages use goes in a file of its own. */
export const buildPages = async (
  plan: OutputPlan,
  { esbuild, checkPath, folder }: BuildDeps,
): Promise<BuiltScripts> => {
  const { outputFiles, metafile } = await esbuild.build({
    ...optionsFor(plan, folder),
    splitting: true,
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: assetLoaders('dataurl'),
    plugins: [checkFiles(checkPath), useSharedModules, leaveOutStyles],
  });
  return { files: outputFiles, sources: sourcesIn(folder, metafile) };
};

/** Lets older packages in a backend use `require`, which an ES module doesn't have. */
const ADD_REQUIRE = [
  "import { createRequire as offtabCreateRequire } from 'node:module';",
  'globalThis.require ??= offtabCreateRequire(import.meta.url);',
].join('\n');

/** Builds an app's backend, with the packages it uses. Compiled ones stay in `node_modules`. */
export const buildBackend = async (
  plan: OutputPlan,
  { esbuild, checkPath, folder }: BuildDeps,
): Promise<readonly OutputFile[]> => {
  // A backend has one file.
  const [entry = ''] = Object.keys(plan.entries);
  const outputFolder = dirname(join(folder, plan.name, entry));
  const { outputFiles } = await esbuild.build({
    ...optionsFor(plan, folder),
    platform: 'node',
    // The oldest one that Offtab uses. See `node-probe.ts`.
    target: 'node22.18',
    external: ['offtab'],
    banner: { js: ADD_REQUIRE },
    plugins: [checkFiles(checkPath), leaveOutCompiled(checkPath, outputFolder)],
  });
  return outputFiles;
};
