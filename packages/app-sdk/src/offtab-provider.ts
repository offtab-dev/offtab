import { createContext, createElement, useContext } from 'react';
import type { ReactNode } from 'react';
import type { AppContext } from './app-context.ts';

const Context = createContext<AppContext | undefined>(undefined);

export interface OfftabProviderProps {
  /** The `context` that `mount()` was given. */
  readonly context: AppContext;
  readonly children?: ReactNode;
}

/** Makes the hooks work in React that a page renders itself, from `mount()`. */
export const OfftabProvider = ({ context, children }: OfftabProviderProps) =>
  createElement(Context, { value: context }, children);

export const useAppContext = (): AppContext => {
  const context = useContext(Context);
  if (context) return context;
  throw new Error('Offtab hooks only work inside an Offtab page, or inside <OfftabProvider>.');
};
