import { useStorage } from '@offtab/app-sdk';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, getFixtures, getStatus } from './matchday-api.ts';
import type { Fixture, Status } from './matchday-api.ts';

const REFRESH_MS = 30_000;
const RETRY_MS = 1000;

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  readonly team: number;
  readonly startingSoon: boolean;
  readonly kickOff: boolean;
  readonly goals: boolean;
  readonly fullTime: boolean;
}

export interface Matchday extends Status {
  readonly fixtures: readonly Fixture[];
  readonly settings: Settings;
  readonly updatedAt: Date;
}

/**
 * Loads the matches every 30 seconds. The backend decides when to ask the source again. If it fails,
 * `matchday` keeps what it had.
 */
export const useMatchday = () => {
  const { getAppConfig } = useStorage();
  const [matchday, setMatchday] = useState<Matchday>();
  const [problem, setProblem] = useState<string>();

  /** Gives how long to wait before the next one. */
  const load = useCallback(async (): Promise<number> => {
    try {
      const [config, status, fixtures] = await Promise.all([
        getAppConfig(),
        getStatus(),
        getFixtures(),
      ]);
      const settings = config as unknown as Settings;
      setMatchday({ ...status, fixtures, settings, updatedAt: new Date() });
      setProblem(undefined);
      return REFRESH_MS;
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      const isStarting = error instanceof ApiError && error.isStarting;
      return isStarting ? RETRY_MS : REFRESH_MS;
    }
  }, [getAppConfig]);

  useEffect(() => {
    let timer: number | undefined;
    let isOpen = true;
    const loadForever = async () => {
      const delay = await load();
      if (isOpen) timer = window.setTimeout(() => void loadForever(), delay);
    };
    void loadForever();
    return () => {
      isOpen = false;
      window.clearTimeout(timer);
    };
  }, [load]);

  return { matchday, problem, refresh: load };
};
