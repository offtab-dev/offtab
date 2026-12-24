import type { ComponentType } from 'react';
import type { AppPageSummary } from '../../../shared/app-summary';

/** What Offtab gives an app's `mount()`. */
export interface AppContext {
  readonly app: { readonly name: string; readonly displayName: string; readonly version: string };
  /** Opens another of the app's pages, such as `/settings`. */
  readonly navigate: (route: string) => void;
}

type Unmount = () => void;

/** The app may do nothing on unmount, or be async. */
export type Mount = (element: HTMLElement, context: AppContext) => unknown;

export type AppEntry =
  | { readonly kind: 'component'; readonly Component: ComponentType }
  | { readonly kind: 'mount'; readonly mount: Mount };

type AppModule = Readonly<Record<string, unknown>>;

const isMount = (value: unknown): value is Mount => typeof value === 'function';

export const isUnmount = (value: unknown): value is Unmount => typeof value === 'function';

/** A function or class, or what `memo`, `lazy` and `forwardRef` return. */
const isComponent = (value: unknown): value is ComponentType =>
  typeof value === 'function' ||
  (typeof value === 'object' && value !== null && '$$typeof' in value);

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

/** How often each script was asked for again. A browser keeps the first copy of each URL. */
const reloads = new Map<string, number>();

/** Makes the next `loadEntry` fetch the script again. */
export const forgetScript = (script: string): void => {
  reloads.set(script, (reloads.get(script) ?? 0) + 1);
};

export const loadEntry = async (
  { script, mountFunction }: Pick<AppPageSummary, 'script' | 'mountFunction'>,
  version: string,
): Promise<AppEntry> => {
  const url = `${script}?v=${encodeURIComponent(version)}-${String(reloads.get(script) ?? 0)}`;
  const module = (await import(/* @vite-ignore */ url)) as AppModule;
  return pickEntry(module, mountFunction);
};
