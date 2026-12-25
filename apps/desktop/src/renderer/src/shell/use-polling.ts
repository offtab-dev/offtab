import { useEffect } from 'react';

const REFRESH_INTERVAL_MS = 1000;

/** Keeps a store up to date. The shell's loader fetches it first. */
export const usePolling = (refresh: () => Promise<void>): void => {
  useEffect(() => {
    const timer = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [refresh]);
};
