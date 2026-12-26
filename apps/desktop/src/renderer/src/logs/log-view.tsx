import { Button } from '@offtab/app-sdk';
import { useLayoutEffect, useRef, useState } from 'react';
import { useLog } from './use-log';

/** Scrolling is rarely exact, so this close still counts as the end. */
const END_MARGIN_PX = 8;

const isAtEnd = ({ scrollHeight, scrollTop, clientHeight }: HTMLElement): boolean =>
  scrollHeight - scrollTop - clientHeight <= END_MARGIN_PX;

/** An app's log. It follows new lines, and holds still while the user has scrolled up. */
export const LogView = ({ name }: { readonly name: string }) => {
  const [isFollowing, setIsFollowing] = useState(true);
  const scroller = useRef<HTMLPreElement>(null);
  const text = useLog(name, isFollowing);

  useLayoutEffect(() => {
    if (isFollowing) scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [text, isFollowing]);

  if (text === undefined) return null;
  if (text === '') return <p className="m-0 text-muted">Nothing logged yet.</p>;
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-line bg-panel">
      <pre
        ref={scroller}
        onScroll={({ currentTarget }) => {
          setIsFollowing(isAtEnd(currentTarget));
        }}
        className="m-0 h-full overflow-y-auto p-3.5 font-mono text-xs wrap-anywhere whitespace-pre-wrap"
      >
        {text}
      </pre>
      {!isFollowing && (
        <Button
          className="absolute right-5 bottom-3"
          onClick={() => {
            setIsFollowing(true);
          }}
        >
          Jump to latest
        </Button>
      )}
    </div>
  );
};
