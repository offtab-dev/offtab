import { useEffect, useState } from 'react';

const CHECK_INTERVAL_MS = 500;

/** How often each app was tried again. Kept, so opening its page later doesn't bring back a failure. */
const retries = new Map<string, number>();

const revisionOf = (name: string, stamp: string): string =>
  `${stamp}-${String(retries.get(name) ?? 0)}`;

/** Drops stylesheets from earlier revisions, or rules deleted from a file would still apply. */
const removeOldStyles = (name: string, revision: string): void => {
  const folder = `offtab://apps/${name}/ui@`;
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) {
    const isOld = link.href.startsWith(folder) && !link.href.startsWith(`${folder}${revision}/`);
    if (isOld) link.remove();
  }
};

interface UiRevision {
  /** `undefined` until Offtab has looked at the app's files. */
  readonly revision: string | undefined;
  /** Looks at the files again, and gives a new revision even if they're the same. */
  readonly retry: () => void;
}

/** Which copy of an app's files to show. In dev mode it changes soon after they do. */
export const useUiRevision = (name: string, isDevMode: boolean): UiRevision => {
  const [revision, setRevision] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    let timer: number | undefined;
    let lastStamp: string | undefined;

    const check = async (): Promise<void> => {
      const { stamp } = await window.offtab.invoke('apps.getUiStamp', { name });
      if (!isCurrent) return;
      // A change must hold for two checks, so a half-finished build isn't shown.
      if (lastStamp === undefined || lastStamp === stamp) setRevision(revisionOf(name, stamp));
      lastStamp = stamp;
      if (isDevMode) timer = window.setTimeout(() => void check(), CHECK_INTERVAL_MS);
    };
    void check();
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [name, isDevMode, attempt]);

  useEffect(() => {
    if (revision !== undefined) removeOldStyles(name, revision);
  }, [name, revision]);

  const retry = (): void => {
    retries.set(name, (retries.get(name) ?? 0) + 1);
    // Hides the page at once, so the old error doesn't look like the new result.
    setRevision(undefined);
    setAttempt((count) => count + 1);
  };
  return { revision, retry };
};
