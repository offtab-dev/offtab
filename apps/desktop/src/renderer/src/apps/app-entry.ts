import type { Mount } from '@offtab/app-sdk';
import type { ComponentType } from 'react';
import type { AppPageSummary } from '../../../shared/app-summary';

type Unmount = () => void;

export type AppEntry =
  | { readonly kind: 'component'; readonly Component: ComponentType }
  | { readonly kind: 'mount'; readonly mount: Mount };

type AppModule = Readonly<Record<string, unknown>>;

const isMount = (value: unknown): value is Mount => typeof value === 'function';

export const isUnmount = (value: unknown): value is Unmount => typeof value === 'function';

/** A function or class, or what `memo`, `lazy` and `forwardRef` return. */
const isComponent = (value: unknown): value is ComponentType => {
  if (typeof value === 'function') return true;
  return typeof value === 'object' && value !== null && '$$typeof' in value;
};

/** How to show a page: the export its manifest names, a React component, or `mount()`. */
export const pickEntry = (module: AppModule, mountFunction: string | null): AppEntry => {
  if (mountFunction !== null) {
    const mount = module[mountFunction];
    if (isMount(mount)) return { kind: 'mount', mount };
    throw new Error(`The page doesn't export a function called "${mountFunction}".`);
  }
  if (isComponent(module.default)) return { kind: 'component', Component: module.default };
  if (isMount(module.mount)) return { kind: 'mount', mount: module.mount };
  throw new Error('The page needs a React component as its default export, or a mount() function.');
};

/**
 * Puts the revision in a file's folder: `/ui@{revision}/index.js`. A browser keeps the first copy of
 * each URL, and files that this one loads by relative path get the new revision too.
 */
export const withRevision = (url: string, revision: string): string =>
  url.replace(/^(offtab:\/\/apps\/[^/]+\/ui)\//, `$1@${revision}/`);

export const loadEntry = async (
  { script, mountFunction }: Pick<AppPageSummary, 'script' | 'mountFunction'>,
  revision: string,
): Promise<AppEntry> => {
  const module = (await import(/* @vite-ignore */ withRevision(script, revision))) as AppModule;
  return pickEntry(module, mountFunction);
};
