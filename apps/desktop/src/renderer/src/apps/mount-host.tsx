import type { AppContext, Mount } from '@offtab/app-sdk';
import { useEffect, useRef, useState } from 'react';
import { isUnmount } from './app-entry';

/** Mounts into a new element. Returns what to call when the page closes. */
const start = (
  host: HTMLElement,
  mount: Mount,
  context: AppContext,
  onError: (error: unknown) => void,
): (() => void) => {
  const element = document.createElement('div');
  // Not a class: Offtab's classes don't reach an isolated app.
  element.style.height = '100%';
  host.append(element);

  const run = async (): Promise<unknown> => {
    try {
      return await mount(element, context);
    } catch (error) {
      onError(error);
      return undefined;
    }
  };
  const mounted = run();

  // Waits for a slow mount(), so its unmount is never missed.
  const stop = async (): Promise<void> => {
    const unmount = await mounted;
    try {
      if (isUnmount(unmount)) unmount();
    } catch (error) {
      reportError(error);
    }
    element.remove();
  };
  return () => void stop();
};

interface MountHostProps {
  readonly mount: Mount;
  readonly context: AppContext;
}

/** Shows a page that draws itself with `mount(element, context)`. */
export const MountHost = ({ mount, context }: MountHostProps) => {
  const host = useRef<HTMLDivElement>(null);
  const [failure, setFailure] = useState<{ readonly error: unknown }>();

  useEffect(() => {
    if (!host.current) return undefined;
    return start(host.current, mount, context, (error) => {
      setFailure({ error });
    });
  }, [mount, context]);

  // Thrown while rendering, so the error boundary shows it.
  if (failure) throw failure.error;
  return <div ref={host} style={{ height: '100%' }} />;
};
