import { useEffect, useState } from 'react';

const REFRESH_INTERVAL_MS = 1000;

/** The end of an app's log, kept up to date while following. `undefined` until it's read. */
export const useLog = (name: string, isFollowing: boolean): string | undefined => {
  const [text, setText] = useState<string>();

  useEffect(() => {
    if (!isFollowing) return;
    let isCurrent = true;
    let knownStamp: string | null = null;
    const refresh = async (): Promise<void> => {
      const log = await window.offtab.invoke('apps.getLog', { name, knownStamp });
      if (!isCurrent || log.text === null) return;
      knownStamp = log.stamp;
      setText(log.text);
    };
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [name, isFollowing]);

  return text;
};
