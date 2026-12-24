import { useEffect } from 'react';
import { useAppsStore } from './apps-store';

const REFRESH_INTERVAL_MS = 1000;

/** Keeps the list of apps up to date. The shell's loader fetches it first. */
export const useAppsRefresh = (): void => {
  const refresh = useAppsStore((state) => state.refresh);

  useEffect(() => {
    const timer = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [refresh]);
};
