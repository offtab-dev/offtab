import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface PlainPageProps {
  readonly accentStyle: CSSProperties;
  readonly children: (portalContainer: HTMLElement) => ReactNode;
}

/** Shows the page of an app that isn't isolated. Its menus and dialogs go at the end of the body. */
export const PlainPage = ({ accentStyle, children }: PlainPageProps) => {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <>
      {createPortal(
        <div ref={setContainer} style={{ display: 'contents', ...accentStyle }} />,
        document.body,
      )}
      {container && children(container)}
    </>
  );
};
