import { expect, it } from 'vitest';
import { shorten } from './shorten';

it.each([
  ['Goal', 'Goal'],
  ['Goal!', 'Goal!'],
  ['Goals!', 'Goal…'],
  ['🥅🥅🥅', '🥅🥅…'],
  ['A 👨‍👩‍👧', 'A …'],
])('shortens "%s" to "%s"', (text, short) => {
  expect(shorten(text, 5)).toBe(short);
});
