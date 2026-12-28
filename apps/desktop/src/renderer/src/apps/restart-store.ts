import { create } from 'zustand';
import type { AppSummary } from '../../../shared/app-summary';
import { useBackendsStore } from '../backends/backends-store';
import { messageOf } from '../ipc-error';
import { useAppSwitchStore } from './app-switch-store';
import { useAppsStore } from './apps-store';

interface RestartState {
  /** How often each app's page was started again. A map, because an app may be called "constructor". */
  readonly counts: ReadonlyMap<string, number>;
  /** Starts an app's open page again, with its latest files. */
  readonly reloadPage: (name: string) => void;
  /** Starts an app's backend and page again. Opens a dialog if it fails. */
  readonly restart: (app: AppSummary) => Promise<void>;
}

export const useRestartStore = create<RestartState>()((set, get) => ({
  counts: new Map(),
  reloadPage: (name) => {
    set(({ counts }) => ({ counts: new Map(counts).set(name, (counts.get(name) ?? 0) + 1) }));
  },
  restart: async (app) => {
    const { name } = app;
    if (name === null) return;
    try {
      await window.offtab.invoke('apps.restart', { name });
    } catch (error) {
      const problems = [messageOf(error)];
      useAppSwitchStore.getState().setDialog({ kind: 'problem', app, problems });
      return;
    }
    // First, so the page starts with what app.json says now.
    await Promise.all([useAppsStore.getState().refresh(), useBackendsStore.getState().refresh()]);
    get().reloadPage(name);
  },
}));
