import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { AppSummary } from '../../../shared/app-summary';
import { isUnmount } from './app-entry';
import type { AppContext, Mount } from './app-entry';
import { appPagePath } from './app-page-path';

/** Mounts into a new element. Returns what to call when the page closes. */
const start = (
  host: HTMLElement,
  mount: Mount,
  context: AppContext,
  onError: (error: unknown) => void,
): (() => void) => {
  const element = document.createElement('div');
  element.className = 'h-full';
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
  readonly app: AppSummary;
  readonly mount: Mount;
}

/** Shows a page that draws itself with `mount(element, context)`. */
export const MountHost = ({ app, mount }: MountHostProps) => {
  const host = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [failure, setFailure] = useState<{ readonly error: unknown }>();
  const { displayName } = app;
  const name = app.name ?? '';
  const version = app.version ?? '';

  useEffect(() => {
    if (!host.current) return undefined;
    const context: AppContext = {
      app: { name, displayName, version },
      navigate: (route) => void navigate(appPagePath(name, route)),
    };
    return start(host.current, mount, context, (error) => {
      setFailure({ error });
    });
  }, [mount, name, displayName, version, navigate]);

  // Thrown while rendering, so the error boundary shows it.
  if (failure) throw failure.error;
  return <div ref={host} className="h-full" />;
};
