import { createRequire } from 'node:module';
import { runnerImport } from 'vite';
import type { Plugin } from 'vite';
import {
  IMPORT_MAP,
  SHARED_MODULES,
  SHARED_MODULES_GLOBAL,
  sharedModulePath,
} from './src/shared/shared-modules';
import type { SharedModule } from './src/shared/shared-modules';

const require = createRequire(import.meta.url);

/** The SDK is TSX, which only Vite can load. React is CommonJS, which only Node can. */
const load = async (name: SharedModule): Promise<object> => {
  if (name !== '@offtab/app-sdk') return require(name) as object;
  const { module } = await runnerImport<object>(require.resolve(name), { configFile: false });
  return module;
};

/** A module that passes on Offtab's copy. ES modules must list the names they export. */
const sourceOf = async (name: SharedModule): Promise<string> => {
  const names = Object.keys(await load(name)).filter((key) => key !== 'default');
  return [
    `const shared = globalThis.${SHARED_MODULES_GLOBAL}['${name}'];`,
    'export default shared.default;',
    `export const { ${names.join(', ')} } = shared;`,
    '',
  ].join('\n');
};

interface SharedFile {
  readonly path: string;
  readonly source: string;
}

const makeSharedFiles = (): Promise<readonly SharedFile[]> =>
  Promise.all(
    SHARED_MODULES.map(async (name) => ({
      path: sharedModulePath(name),
      source: await sourceOf(name),
    })),
  );

/** Adds the import map to the page, and serves the modules it points to. */
export const sharedModulesPlugin = (): Plugin => ({
  name: 'offtab-shared-modules',
  transformIndexHtml: () => [
    {
      tag: 'script',
      attrs: { type: 'importmap' },
      children: IMPORT_MAP,
      injectTo: 'head-prepend',
    },
  ],
  configureServer: async (server) => {
    const files = await makeSharedFiles();
    server.middlewares.use((request, response, next) => {
      const file = files.find(({ path }) => path === request.url);
      if (!file) {
        next();
        return;
      }
      response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      response.end(file.source);
    });
  },
  // eslint-disable-next-line no-restricted-syntax -- Vite passes emitFile through `this`.
  async generateBundle() {
    for (const { path, source } of await makeSharedFiles()) {
      this.emitFile({ type: 'asset', fileName: path.slice(1), source });
    }
  },
});
