import { expect, it } from 'vitest';
import { changeNote, createNote, keepOnBoard, moveNote } from './notes.ts';
import type { Note } from './notes.ts';

const OPTIONS = { colour: 'pink', isTilted: true } as const;

const createNotes = (count: number): readonly Note[] => {
  const notes: Note[] = [];
  while (notes.length < count) notes.push(createNote(notes, OPTIONS));
  return notes;
};

it('puts each new note on top, away from the last one', () => {
  const [first, second] = createNotes(2);
  expect(second?.x).toBeGreaterThan(first?.x ?? 0);
  expect(second?.layer).toBeGreaterThan(first?.layer ?? 0);
  expect(second?.id).not.toBe(first?.id);
});

it('tilts notes a little, unless that is off', () => {
  for (const { tilt } of createNotes(50)) expect(Math.abs(tilt)).toBeLessThanOrEqual(3);
  expect(createNote([], { colour: 'blue', isTilted: false })).toMatchObject({
    colour: 'blue',
    tilt: 0,
  });
});

it('changes and moves only one note', () => {
  const notes = createNotes(3);
  const id = notes[0]?.id ?? '';
  const changed = changeNote(notes, id, { text: 'Milk' });
  expect(changed.map(({ text }) => text)).toEqual(['Milk', '', '']);
  const moved = moveNote(changed, id, { x: 5, y: 6 });
  expect(moved[0]).toMatchObject({ text: 'Milk', x: 5, y: 6, layer: 4 });
  expect(moved.slice(1)).toEqual(notes.slice(1));
});

it('keeps notes on the board', () => {
  const board = { width: 800, height: 600 };
  expect(keepOnBoard({ x: 100, y: 200 }, board)).toEqual({ x: 100, y: 200 });
  expect(keepOnBoard({ x: -20, y: 900 }, board)).toEqual({ x: 0, y: 420 });
  expect(keepOnBoard({ x: 50, y: 50 }, { width: 100, height: 100 })).toEqual({ x: 0, y: 0 });
});
