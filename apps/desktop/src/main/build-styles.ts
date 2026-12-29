import { glob, readFile, stat } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { OutputFile, Plugin } from 'esbuild';
import { compile } from 'tailwindcss';
import { assetLoaders, checkFiles } from './build-scripts';
import type { BuildDeps } from './build-scripts';
import type { CheckPath } from './build-path-check';
import { findCandidates } from './tailwind-candidates';
import { findBundledStylesheet, sdkComponentCode } from './tailwind-files';

/** An address in CSS that starts from the stylesheet's own folder, such as `url(./a.woff2)`. */
const RELATIVE_URL = /url\(\s*(["']?)(?!["']|[a-z]+:|[/#])([^"')]+)\1\s*\)/gi;

const isStylesheet = (path: string): boolean => path.endsWith('.css');
const isFromPackage = (path: string): boolean => path.includes(`${sep}node_modules${sep}`);

/** Where `@import` leads: a file near the stylesheet, or one in a package. */
type FindStylesheet = (id: string, base: string) => Promise<string>;

const candidatesIn = async (paths: readonly string[]): Promise<readonly string[]> => {
  const codes = await Promise.all(paths.map((path) => readFile(path, 'utf8')));
  return codes.flatMap((code) => [...findCandidates(code)]);
};

interface TailwindSource {
  readonly base: string;
  readonly pattern: string;
  readonly negated: boolean;
}

/** The classes in what a stylesheet's `@source` names, such as a package of components. */
const candidatesFor = async (
  { base, pattern }: TailwindSource,
  checkPath: CheckPath,
): Promise<readonly string[]> => {
  if (pattern.includes('@offtab/app-sdk')) return [...findCandidates(sdkComponentCode())];
  const named = resolve(base, pattern);
  const paths: string[] = [];
  for await (const path of glob([named, join(named, '**/*')])) {
    if (!(await stat(path)).isFile()) continue;
    await checkPath(path);
    paths.push(path);
  }
  return candidatesIn(paths);
};

const refusePlugin = (id: string): never => {
  throw new Error(
    `Offtab doesn't run Tailwind plugins or config files, such as "${id}". Use CSS instead.`,
  );
};

/** Tailwind puts imported stylesheets in one file, so addresses in them must work from anywhere. */
const withFullUrls = (css: string, folder: string): string =>
  css.replace(
    RELATIVE_URL,
    (_match, _quote, path: string) => `url(${JSON.stringify(resolve(folder, path))})`,
  );

const compileStylesheet = async (
  path: string,
  candidates: readonly string[],
  findStylesheet: FindStylesheet,
  checkPath: CheckPath,
): Promise<string> => {
  const loadStylesheet = async (id: string, base: string) => {
    const bundled = findBundledStylesheet(id, base);
    if (bundled) return bundled;
    const file = await findStylesheet(id, base);
    await checkPath(file);
    const folder = dirname(file);
    return {
      path: file,
      base: folder,
      content: withFullUrls(await readFile(file, 'utf8'), folder),
    };
  };
  const compiled = await compile(await readFile(path, 'utf8'), {
    base: dirname(path),
    from: path,
    loadStylesheet,
    loadModule: refusePlugin,
  });
  const extra: string[] = [];
  for (const source of compiled.sources) {
    if (!source.negated) extra.push(...(await candidatesFor(source, checkPath)));
  }
  return compiled.build([...candidates, ...extra]);
};

/** Runs the app's own stylesheets through Tailwind. Ones from packages are used as they are. */
const useTailwind = (candidates: readonly string[], checkPath: CheckPath): Plugin => ({
  name: 'offtab-tailwind',
  setup: (build) => {
    const findStylesheet: FindStylesheet = async (id, base) => {
      const found = await build.resolve(id, { kind: 'import-rule', resolveDir: base });
      if (found.errors.length === 0) return found.path;
      throw new Error(`Offtab couldn't find the stylesheet "${id}".`);
    };
    build.onLoad({ filter: /\.css$/, namespace: 'file' }, async ({ path }) => {
      if (isFromPackage(path)) return undefined;
      try {
        const contents = await compileStylesheet(path, candidates, findStylesheet, checkPath);
        return { contents, loader: 'css', resolveDir: dirname(path) };
      } catch (error) {
        const text = error instanceof Error ? error.message : String(error);
        return { errors: [{ text, location: { file: path } }] };
      }
    });
  },
});

/** Builds every stylesheet that an app's pages import into one `index.css`. */
export const buildStyles = async (
  sources: readonly string[],
  { esbuild, checkPath, folder }: BuildDeps,
): Promise<readonly OutputFile[]> => {
  const stylesheets = sources.filter(isStylesheet);
  if (stylesheets.length === 0) return [];

  const scripts = sources.filter((path) => !isStylesheet(path) && !isFromPackage(path));
  const candidates = await candidatesIn(scripts);
  const imports = stylesheets.map((path) => `@import ${JSON.stringify(path)};`);
  const { outputFiles } = await esbuild.build({
    absWorkingDir: folder,
    stdin: { contents: imports.join('\n'), loader: 'css', resolveDir: folder },
    outfile: join(folder, 'ui', 'index.css'),
    bundle: true,
    logLevel: 'silent',
    write: false,
    loader: assetLoaders('file'),
    plugins: [checkFiles(checkPath), useTailwind(candidates, checkPath)],
  });
  return outputFiles;
};
