import type { ComponentProps } from 'react';

const MAX_LETTERS = 500;
const PAPER_TEXT =
  'absolute inset-0 size-full px-4 pt-8 pb-3 text-left text-[22px] leading-tight wrap-anywhere whitespace-pre-wrap focus-ring';

const focusOn = (element: HTMLElement | null): void => {
  element?.focus();
};

const focusAtEnd = (box: HTMLTextAreaElement | null): void => {
  box?.focus();
  box?.setSelectionRange(box.value.length, box.value.length);
};

interface NoteEditorProps {
  readonly text: string;
  readonly onChange: (text: string) => void;
  readonly onBlur: () => void;
  readonly onEscape: () => void;
}

/** Takes the keyboard's focus when it appears. */
export const NoteEditor = ({ text, onChange, onBlur, onEscape }: NoteEditorProps) => (
  <textarea
    ref={focusAtEnd}
    aria-label="Note text"
    maxLength={MAX_LETTERS}
    value={text}
    onChange={(event) => {
      onChange(event.target.value);
    }}
    onBlur={onBlur}
    onKeyDown={(event) => {
      if (event.key === 'Escape') onEscape();
    }}
    className={`${PAPER_TEXT} resize-none`}
  />
);

interface NoteTextProps extends ComponentProps<'button'> {
  readonly text: string;
  /** Takes the keyboard's focus when it appears, such as after an edit. */
  readonly isFocused: boolean;
}

/** The text as a button that covers the note, to edit or move it. */
export const NoteText = ({ text, isFocused, ...handlers }: NoteTextProps) => (
  <button
    {...handlers}
    ref={isFocused ? focusOn : undefined}
    type="button"
    aria-label={text === '' ? 'Empty note' : undefined}
    aria-describedby="note-help"
    className={`${PAPER_TEXT} flex cursor-grab touch-none items-start overflow-y-auto select-none active:cursor-grabbing`}
  >
    {text}
  </button>
);
