import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, RefObject } from 'react';
import { keepOnBoard } from './notes.ts';
import type { Position } from './notes.ts';

/** A press that moves less than this is a click. */
const CLICK_PIXELS = 4;
const KEY_PIXELS = 10;

const ARROWS: Readonly<Partial<Record<string, Position>>> = {
  ArrowLeft: { x: -KEY_PIXELS, y: 0 },
  ArrowRight: { x: KEY_PIXELS, y: 0 },
  ArrowUp: { x: 0, y: -KEY_PIXELS },
  ArrowDown: { x: 0, y: KEY_PIXELS },
};

/** `offsetLeft` ignores the tilt. */
const readPosition = (note: HTMLElement): Position => ({ x: note.offsetLeft, y: note.offsetTop });

const moveBy = (note: HTMLElement, from: Position, by: Position): Position => {
  const board = note.offsetParent;
  const size = { width: board?.clientWidth ?? 0, height: board?.clientHeight ?? 0 };
  return keepOnBoard({ x: from.x + by.x, y: from.y + by.y }, size);
};

type Note = RefObject<HTMLElement | null>;
type OnMove = (to: Position) => void;

interface Press {
  readonly note: HTMLElement;
  /** Where the note was. */
  readonly from: Position;
  readonly pointer: Position;
}

/** `dragged` is where the note is during a drag. */
const useDrag = (note: Note, onMove: OnMove, onClick: () => void) => {
  const press = useRef<Press>(undefined);
  /** The browser also sends a click at the end of a drag. */
  const isDragClick = useRef(false);
  const [dragged, setDragged] = useState<Position>();

  const stop = () => {
    press.current = undefined;
    setDragged(undefined);
  };
  const handlers = {
    onPointerDown: ({ button, currentTarget, pointerId, clientX, clientY }: PointerEvent) => {
      if (button !== 0 || !note.current) return;
      isDragClick.current = false;
      currentTarget.setPointerCapture(pointerId);
      const pointer = { x: clientX, y: clientY };
      press.current = { note: note.current, from: readPosition(note.current), pointer };
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      if (!press.current) return;
      const { pointer, from } = press.current;
      const by = { x: clientX - pointer.x, y: clientY - pointer.y };
      if (!dragged && Math.hypot(by.x, by.y) < CLICK_PIXELS) return;
      setDragged(moveBy(press.current.note, from, by));
    },
    onPointerUp: () => {
      if (dragged) onMove(dragged);
      isDragClick.current = dragged !== undefined;
      stop();
    },
    onPointerCancel: stop,
    onClick: () => {
      if (!isDragClick.current) onClick();
      isDragClick.current = false;
    },
  };
  return { dragged, handlers };
};

/**
 * Moves a note with the pointer or the arrow keys. Put `handlers` on a button inside the note.
 * `onMove` gets where it ends up.
 */
export const useMove = (note: Note, onMove: OnMove, onClick: () => void) => {
  const { dragged, handlers } = useDrag(note, onMove, onClick);
  const onKeyDown = (event: KeyboardEvent) => {
    const by = ARROWS[event.key];
    if (!by || !note.current) return;
    event.preventDefault();
    onMove(moveBy(note.current, readPosition(note.current), by));
  };
  return { dragged, handlers: { ...handlers, onKeyDown } };
};
