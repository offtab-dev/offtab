import { useEffect, useState } from 'react';
import { useRestartStore } from './restart-store';

/** Drops stylesheets from earlier revisions, or rules deleted from a file would still apply. */
const removeOldStyles = (name: string, revision: string): void => {
  const folder = `offtab://apps/${name}/ui@`;
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) {
    const isOld = link.href.startsWith(folder) && !link.href.startsWith(`${folder}${revision}/`);
    if (isOld) link.remove();
  }
};

/**
 * Which copy of an app's files to show. It's new after a restart, even if the files are the same.
 * `undefined` until Offtab has looked at them, which also hides the page from before a restart.
 */
export const useUiRevision = (name: string): string | undefined => {
  const count = useRestartStore(({ counts }) => counts.get(name) ?? 0);
  const [found, setFound] = useState<{ readonly stamp: string; readonly count: number }>();
  const revision = found?.count === count ? `${found.stamp}-${String(count)}` : undefined;

  useEffect(() => {
    let isCurrent = true;
    const check = async (): Promise<void> => {
      const { stamp } = await window.offtab.invoke('apps.getUiStamp', { name });
      if (isCurrent) setFound({ stamp, count });
    };
    void check();
    return () => {
      isCurrent = false;
    };
  }, [name, count]);

  useEffect(() => {
    if (revision !== undefined) removeOldStyles(name, revision);
  }, [name, revision]);

  return revision;
};
