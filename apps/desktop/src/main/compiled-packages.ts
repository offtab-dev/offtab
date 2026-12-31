import { isBuiltin } from 'node:module';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'esbuild';
import type { CheckPath } from './build-path-check';
import { listFiles } from './file-stamp';
import { readJsonObject } from './json-file';

/** Up to a file's own package, such as `/app/node_modules/@scope/name`. */
const PACKAGE_FOLDER = /^(.*[\\/]node_modules)[\\/](?:@[^\\/]+[\\/])?[^\\/]+/;
const NESTED_PACKAGES = `node_modules${sep}`;
/** Marks the plugin's own question to esbuild, so it doesn't answer itself. */
const ASKING = Symbol('asking');

const isCompiledFile = (path: string): boolean => path === 'binding.gyp' || path.endsWith('.node');

const hasCompiledFile = async (folder: string): Promise<boolean> => {
  const files = (await listFiles(folder)) ?? [];
  return files.filter((path) => !path.startsWith(NESTED_PACKAGES)).some(isCompiledFile);
};

/** Some packages keep the compiled part for each system in a package of its own. */
const optionalPackagesOf = async (folder: string, parent: string): Promise<readonly string[]> => {
  const { optionalDependencies } = await readJsonObject(join(folder, 'package.json'));
  if (typeof optionalDependencies !== 'object' || optionalDependencies === null) return [];
  const places = [join(folder, 'node_modules'), parent];
  return Object.keys(optionalDependencies).flatMap((name) =>
    places.map((place) => join(place, name)),
  );
};

/** Whether a file is in a package with a part that was compiled for one system. */
export const isInCompiledPackage = async (file: string): Promise<boolean> => {
  const [folder, parent] = PACKAGE_FOLDER.exec(file) ?? [];
  if (folder === undefined || parent === undefined) return false;
  const folders = [folder, ...(await optionalPackagesOf(folder, parent))];
  const results = await Promise.all(folders.map(hasCompiledFile));
  return results.includes(true);
};

/** What an `import` in one folder calls a file. */
const importPath = (from: string, file: string): string => {
  const path = relative(from, file).split(sep).join('/');
  return path.startsWith('.') ? path : `./${path}`;
};

/**
 * Leaves compiled packages out of a backend, because they look for files beside their own. Node loads
 * them when the backend runs. `outputFolder` is where the built file goes.
 */
export const leaveOutCompiled = (checkPath: CheckPath, outputFolder: string): Plugin => ({
  name: 'offtab-leave-out-compiled',
  setup: (build) => {
    build.onResolve({ filter: /^[^./]/ }, async ({ path, kind, pluginData, ...from }) => {
      if (pluginData === ASKING || kind === 'entry-point' || isBuiltin(path)) return undefined;
      const { importer, namespace, resolveDir } = from;
      const question = { importer, namespace, resolveDir, kind, pluginData: ASKING };
      const found = await build.resolve(path, question);
      // esbuild then finds the same problem, and says where it is.
      if (found.errors.length > 0 || found.external) return undefined;
      if (!(await isInCompiledPackage(found.path))) return undefined;
      await checkPath(found.path);
      return { path: importPath(outputFolder, found.path), external: true };
    });
  },
});
