import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  createShadowPage,
  exposeFocusedElement,
  loadStylesheets,
  shareProperties,
} from './shadow-root';
import type { ShadowPage } from './shadow-root';

/** Stops inherited styles, such as Offtab's font. CSS variables still get through. */
const RESET: CSSProperties = { all: 'initial', display: 'block', height: '100%' };

interface IsolatedPageProps {
  readonly styles: readonly string[];
  readonly children: (portalContainer: HTMLElement) => ReactNode;
}

/** Shows an app's page in a shadow root, once its stylesheets have loaded. */
export const IsolatedPage = ({ styles, children }: IsolatedPageProps) => {
  const outer = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<ShadowPage>();
  const [failure, setFailure] = useState<{ readonly error: unknown }>();
  // Text, because the list is a new array each time Offtab refreshes its apps.
  const styleList = JSON.stringify(styles);

  useEffect(() => exposeFocusedElement(), []);

  useEffect(() => {
    const created = createShadowPage();
    let isCurrent = true;
    let removeProperties: (() => void) | undefined;
    outer.current?.append(created.host);

    const load = async (): Promise<void> => {
      try {
        const sheets = await loadStylesheets(created, JSON.parse(styleList) as string[]);
        if (!isCurrent) return;
        removeProperties = shareProperties(sheets);
        setPage(created);
      } catch (error) {
        if (isCurrent) setFailure({ error });
      }
    };
    void load();
    return () => {
      isCurrent = false;
      removeProperties?.();
      created.host.remove();
    };
  }, [styleList]);

  // Thrown while rendering, so the error boundary shows it.
  if (failure) throw failure.error;
  return (
    <div ref={outer} style={RESET}>
      {page && createPortal(children(page.portalContainer), page.content)}
    </div>
  );
};
