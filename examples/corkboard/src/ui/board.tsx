import { useNavigate } from '@offtab/app-sdk';
import { useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ColourPicker } from './colour-picker.tsx';
import { changeNote, createNote, moveNote } from './notes.ts';
import type { Note } from './notes.ts';
import { PaperNote } from './paper-note.tsx';
import type { Settings } from './use-settings.ts';

interface ToolbarProps {
  readonly hasProblem: boolean;
  readonly newButton: RefObject<HTMLButtonElement | null>;
  readonly onNew: () => void;
  readonly children: ReactNode;
}

const Toolbar = ({ hasProblem, newButton, onNew, children }: ToolbarProps) => {
  const navigate = useNavigate();
  return (
    <div className="absolute top-3.5 right-3.5 z-1 flex items-center gap-3 rounded-xl bg-cream/95 px-2.5 py-2 shadow-note">
      {hasProblem && <p role="alert">{"Couldn't save your notes"}</p>}
      <button
        ref={newButton}
        type="button"
        onClick={onNew}
        className="cursor-pointer rounded-lg bg-note-yellow px-3 py-0.5 text-xl focus-ring"
      >
        New note
      </button>
      {children}
      <button
        type="button"
        onClick={() => {
          navigate('/settings');
        }}
        className="cursor-pointer rounded-lg px-2 py-0.5 text-xl underline focus-ring"
      >
        Settings
      </button>
    </div>
  );
};

interface NotesProps {
  readonly notes: readonly Note[];
  readonly newId: string | undefined;
  readonly onChange: (notes: readonly Note[]) => void;
  readonly onDelete: (id: string) => void;
}

/** Its own layer, so notes stay under the toolbar. */
const Notes = ({ notes, newId, onChange, onDelete }: NotesProps) => (
  <section aria-label="Notes" className="absolute inset-0 isolate">
    <p id="note-help" hidden>
      Press Enter to edit, or an arrow key to move.
    </p>
    {notes.map((note) => (
      <PaperNote
        key={note.id}
        note={note}
        isNew={note.id === newId}
        onChange={(changes) => {
          onChange(changeNote(notes, note.id, changes));
        }}
        onMove={(to) => {
          onChange(moveNote(notes, note.id, to));
        }}
        onDelete={() => {
          onDelete(note.id);
        }}
      />
    ))}
  </section>
);

interface BoardProps {
  readonly notes: readonly Note[];
  readonly settings: Settings;
  readonly hasProblem: boolean;
  readonly onChange: (notes: readonly Note[]) => void;
}

export const Board = ({ notes, settings, hasProblem, onChange }: BoardProps) => {
  const [colour, setColour] = useState(settings.colour);
  const [newId, setNewId] = useState<string>();
  const newButton = useRef<HTMLButtonElement>(null);

  const addNote = () => {
    const note = createNote(notes, { colour, isTilted: settings.isTilted });
    setNewId(note.id);
    onChange([...notes, note]);
  };
  const deleteNote = (id: string) => {
    onChange(notes.filter((note) => note.id !== id));
    // The keyboard's focus was on the note.
    newButton.current?.focus();
  };

  return (
    <div className="relative isolate size-full overflow-hidden rounded-md cork">
      <Toolbar hasProblem={hasProblem} newButton={newButton} onNew={addNote}>
        <ColourPicker label="Colour for new notes" colour={colour} onPick={setColour} />
      </Toolbar>
      <Notes notes={notes} newId={newId} onChange={onChange} onDelete={deleteNote} />
    </div>
  );
};
