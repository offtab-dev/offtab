import { createRequire } from 'node:module';
import type { Plugin } from 'vite';
import {
  IMPORT_MAP,
  SHARED_MODULES,
  SHARED_MODULES_GLOBAL,
  sharedModulePath,
} from './src/shared/shared-modules';
import type { SharedModule } from './src/shared/shared-modules';

const require = createRequire(import.meta.url);

/** A module that passes on Offtab's copy. ES modules must list the names they export. */
const sourceOf = (name: SharedModule): string => {
  const names = Object.keys(require(name) as object).filter((key) => key !== 'default');
  return [
    `const shared = globalThis.${SHARED_MODULES_GLOBAL}['${name}'];`,
    'export default shared.default;',
    `export const { ${names.join(', ')} } = shared;`,
    '',
  ].join('\n');
};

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
  configureServer: (server) => {
    const sources = new Map(SHARED_MODULES.map((name) => [sharedModulePath(name), sourceOf(name)]));
    server.middlewares.use((request, response, next) => {
      const source = sources.get(request.url ?? '');
      if (source === undefined) {
        next();
        return;
      }
      response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      response.end(source);
    });
  },
  // eslint-disable-next-line no-restricted-syntax -- Vite passes emitFile through `this`.
  generateBundle() {
    for (const name of SHARED_MODULES) {
      const fileName = sharedModulePath(name).slice(1);
      this.emitFile({ type: 'asset', fileName, source: sourceOf(name) });
    }
  },
});
