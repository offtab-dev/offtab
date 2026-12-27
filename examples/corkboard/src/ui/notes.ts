export const COLOURS = ['yellow', 'pink', 'blue', 'green'] as const;
export type Colour = (typeof COLOURS)[number];

export interface Position {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Note extends Position {
  readonly id: string;
  readonly text: string;
  readonly colour: Colour;
  /** In degrees. */
  readonly tilt: number;
  /** The note with the highest one is on top. */
  readonly layer: number;
}

/** In pixels. */
export const NOTE_SIZE: Size = { width: 190, height: 180 };

const MAX_TILT = 3;
const FIRST_NOTE: Position = { x: 40, y: 70 };
/** Each new note goes a little further along, so it doesn't hide the last one. */
const STEP: Position = { x: 45, y: 30 };
const STEPS = 8;

const findTopLayer = (notes: readonly Note[]): number =>
  Math.max(0, ...notes.map(({ layer }) => layer));

/** To the left or to the right. */
const pickTilt = (): number => (Math.random() - Math.random()) * MAX_TILT;

export const createNote = (
  notes: readonly Note[],
  { colour, isTilted }: { readonly colour: Colour; readonly isTilted: boolean },
): Note => {
  const step = notes.length % STEPS;
  return {
    id: crypto.randomUUID(),
    text: '',
    colour,
    tilt: isTilted ? pickTilt() : 0,
    x: FIRST_NOTE.x + step * STEP.x,
    y: FIRST_NOTE.y + step * STEP.y,
    layer: findTopLayer(notes) + 1,
  };
};

export const changeNote = (
  notes: readonly Note[],
  id: string,
  changes: Partial<Note>,
): readonly Note[] => notes.map((note) => (note.id === id ? { ...note, ...changes } : note));

/** Moves a note, and puts it on top of the others. */
export const moveNote = (notes: readonly Note[], id: string, { x, y }: Position) =>
  changeNote(notes, id, { x, y, layer: findTopLayer(notes) + 1 });

const clamp = (value: number, max: number): number => Math.max(0, Math.min(value, max));

/** The nearest place where the whole note is on the board. */
export const keepOnBoard = ({ x, y }: Position, board: Size): Position => ({
  x: clamp(x, board.width - NOTE_SIZE.width),
  y: clamp(y, board.height - NOTE_SIZE.height),
});
