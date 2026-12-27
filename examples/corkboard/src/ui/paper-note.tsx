import { useRef, useState } from 'react';
import { COLOUR_CLASSES } from './colour-classes.ts';
import { NoteMenu } from './note-menu.tsx';
import { NoteEditor, NoteText } from './note-text.tsx';
import { NOTE_SIZE } from './notes.ts';
import type { Note, Position } from './notes.ts';
import { useMove } from './use-move.ts';

/** Keeps the whole note on the board when the window is smaller than when it was put there. */
const createStyle = ({ x, y }: Position, { tilt, layer }: Note) => ({
  ...NOTE_SIZE,
  left: `max(0px, min(${String(x)}px, 100% - ${String(NOTE_SIZE.width)}px))`,
  top: `max(0px, min(${String(y)}px, 100% - ${String(NOTE_SIZE.height)}px))`,
  rotate: `${String(tilt)}deg`,
  zIndex: layer,
});

const Pin = () => (
  <span className="pointer-events-none absolute top-2 left-1/2 size-4 -translate-x-1/2 rounded-full pin" />
);

export interface PaperNoteProps {
  readonly note: Note;
  readonly isNew: boolean;
  readonly onChange: (changes: Partial<Note>) => void;
  readonly onMove: (to: Position) => void;
  readonly onDelete: () => void;
}

export const PaperNote = ({ note, isNew, onChange, onMove, onDelete }: PaperNoteProps) => {
  const paper = useRef<HTMLElement>(null);
  /** `edited` is after Escape, when the keyboard's focus goes back to the note. */
  const [mode, setMode] = useState<'idle' | 'editing' | 'edited'>(isNew ? 'editing' : 'idle');
  const { dragged, handlers } = useMove(paper, onMove, () => {
    setMode('editing');
  });
  const editor = (
    <NoteEditor
      text={note.text}
      onChange={(text) => {
        onChange({ text });
      }}
      onBlur={() => {
        setMode('idle');
      }}
      onEscape={() => {
        setMode('edited');
      }}
    />
  );
  const text = <NoteText text={note.text} isFocused={mode === 'edited'} {...handlers} />;
  const shadow = dragged ? 'shadow-lifted' : 'shadow-note';
  return (
    <article
      ref={paper}
      style={createStyle(dragged ?? note, note)}
      className={`absolute ${COLOUR_CLASSES[note.colour]} ${shadow}`}
    >
      {mode === 'editing' ? editor : text}
      <Pin />
      <NoteMenu colour={note.colour} onChange={onChange} onDelete={onDelete} />
    </article>
  );
};
