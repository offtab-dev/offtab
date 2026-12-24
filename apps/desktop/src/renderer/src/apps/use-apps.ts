import { useEffect } from 'react';
import { useAppsStore } from './apps-store';

const REFRESH_INTERVAL_MS = 1000;

/** Keeps the list of apps up to date while the calling component is on screen. */
export const useApps = () => {
  const refresh = useAppsStore((state) => state.refresh);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [refresh]);

  return useAppsStore();
};
