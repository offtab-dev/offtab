/** Packages that apps import from Offtab, so React apps share one copy of React. */
export const SHARED_MODULES = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@offtab/app-sdk',
] as const;

export type SharedModule = (typeof SHARED_MODULES)[number];

/** The global that holds Offtab's copies. The files at `sharedModulePath` read it. */
export const SHARED_MODULES_GLOBAL = '__offtabModules';

export const sharedModulePath = (name: SharedModule): string =>
  `/shared/${name.replace('@', '').replace('/', '-')}.js`;

/** The exact text in the page. The security policy allows it by its hash. */
export const IMPORT_MAP = JSON.stringify({
  imports: Object.fromEntries(SHARED_MODULES.map((name) => [name, sharedModulePath(name)])),
});
