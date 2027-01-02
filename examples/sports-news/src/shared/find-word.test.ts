import { expect, it } from 'vitest';
import { findWord, isSameWord, isSearchable } from './find-word.ts';

it.each([
  ['Real', 'Real Madrid win again', true],
  ['Real', 'They really did it', false],
  ['real madrid', 'REAL MADRID win', true],
  ['Real Madrid', 'Madrid is a real city', false],
  ['Mbappe', "Mbappé's late goal", true],
  ['Mbappé', 'Mbappe scores', true],
  ['Ferrari', "Ferrari's new car", true],
  ['Ferrari', 'Ferrari\u2019s new car', true],
  ['49ers', 'The 49ers: what next?', true],
  ['Real  Madrid', 'Is Real-Madrid next?', true],
  ['!', 'What a goal!', false],
])('looks for %s in "%s"', (word, text, expected) => {
  expect(findWord([text], [word]) === word).toBe(expected);
});

it('gives the first of your words, from any of the texts', () => {
  const texts = ['A late win', 'Ferrari and McLaren are close'];
  expect(findWord(texts, ['Arsenal', 'McLaren', 'Ferrari'])).toBe('McLaren');
});

it('knows words that are the same, and ones with nothing to look for', () => {
  expect(isSameWord('Mbappé', ' mbappe ')).toBe(true);
  expect(isSameWord('Real', 'Real Madrid')).toBe(false);
  expect(isSearchable('F1')).toBe(true);
  expect(isSearchable(' - ')).toBe(false);
});
