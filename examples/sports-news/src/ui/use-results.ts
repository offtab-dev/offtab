import { useEffect, useState } from 'react';
import { ApiError, getResults } from './sports-news-api.ts';
import type { Results } from './sports-news-api.ts';

/** Only asks the backend, which asks ESPN less often. */
const REFRESH_MS = 10_000;
const RETRY_MS = 1000;

/** Whether a feed's first stories are on their way. */
const isWaiting = ({ feeds }: Results): boolean =>
  feeds.some(({ fetchedAt, problem }) => fetchedAt === null && problem === null);

/** The backend's results, kept up to date. If it can't be asked, `results` keeps what it had. */
export const useResults = () => {
  const [results, setResults] = useState<Results>();
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let timer: number | undefined;
    let isOpen = true;

    /** Gives how long to wait before the next one. */
    const load = async (): Promise<number> => {
      try {
        const latest = await getResults();
        setResults(latest);
        setProblem(undefined);
        return isWaiting(latest) ? RETRY_MS : REFRESH_MS;
      } catch (error) {
        setProblem(error instanceof Error ? error.message : String(error));
        const isUnavailable = error instanceof ApiError && error.isUnavailable;
        return isUnavailable ? RETRY_MS : REFRESH_MS;
      }
    };
    const loadForever = async () => {
      const delay = await load();
      if (isOpen) timer = window.setTimeout(() => void loadForever(), delay);
    };
    void loadForever();
    return () => {
      isOpen = false;
      window.clearTimeout(timer);
    };
  }, []);

  return { results, problem };
};
