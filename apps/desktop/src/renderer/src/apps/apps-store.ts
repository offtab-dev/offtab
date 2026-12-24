import { create } from 'zustand';
import type { AppSummary } from '../../../shared/app-summary';
import type { IpcResponse } from '../../../shared/ipc-contract';

interface AppsState {
  /** `undefined` until the first answer. */
  readonly apps: readonly AppSummary[] | undefined;
  /** Whether Offtab lost its list of apps at startup, so every app is new again. */
  readonly wasReset: boolean;
  readonly directory: IpcResponse<'appsDirectory.getStatus'> | undefined;
  /** Missing apps the user will decide about later. Kept until Offtab restarts. */
  readonly postponed: ReadonlySet<string>;
  readonly postpone: (name: string) => void;
  readonly refresh: () => Promise<void>;
}

export const useAppsStore = create<AppsState>()((set) => ({
  apps: undefined,
  wasReset: false,
  directory: undefined,
  postponed: new Set(),
  postpone: (name) => {
    set(({ postponed }) => ({ postponed: new Set(postponed).add(name) }));
  },
  refresh: async () => {
    const [{ apps, wasReset }, directory] = await Promise.all([
      window.offtab.invoke('apps.list'),
      window.offtab.invoke('appsDirectory.getStatus'),
    ]);
    set({ apps, wasReset, directory });
  },
}));
