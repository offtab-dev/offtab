import { useCallback, useEffect, useState } from 'react';
import { ApiError, checkNow, getResults } from './merge-ready-api.ts';
import type { Results } from './merge-ready-api.ts';

/** Only asks the backend, which asks GitHub less often. */
const REFRESH_MS = 10_000;
const RETRY_MS = 1000;

/** The backend's results, kept up to date. If it can't be asked, `results` keeps what it had. */
export const useResults = () => {
  const [results, setResults] = useState<Results>();
  const [problem, setProblem] = useState<string>();
  const [isChecking, setIsChecking] = useState(false);

  /** Gives how long to wait before the next one. */
  const load = useCallback(async (ask: () => Promise<Results>): Promise<number> => {
    try {
      setResults(await ask());
      setProblem(undefined);
      return REFRESH_MS;
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      const isUnavailable = error instanceof ApiError && error.isUnavailable;
      return isUnavailable ? RETRY_MS : REFRESH_MS;
    }
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    let isOpen = true;
    const loadForever = async () => {
      const delay = await load(getResults);
      if (isOpen) timer = window.setTimeout(() => void loadForever(), delay);
    };
    void loadForever();
    return () => {
      isOpen = false;
      window.clearTimeout(timer);
    };
  }, [load]);

  const check = async (): Promise<void> => {
    setIsChecking(true);
    await load(checkNow);
    setIsChecking(false);
  };
  return { results, problem: problem ?? results?.problem ?? undefined, isChecking, check };
};
