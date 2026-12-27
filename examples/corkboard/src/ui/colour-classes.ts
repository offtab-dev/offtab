import type { Colour } from './notes.ts';

/** Whole class names, as Tailwind only finds those. */
export const COLOUR_CLASSES: Readonly<Record<Colour, string>> = {
  yellow: 'bg-note-yellow',
  pink: 'bg-note-pink',
  blue: 'bg-note-blue',
  green: 'bg-note-green',
};

export const COLOUR_NAMES: Readonly<Record<Colour, string>> = {
  yellow: 'Yellow',
  pink: 'Pink',
  blue: 'Blue',
  green: 'Green',
};
