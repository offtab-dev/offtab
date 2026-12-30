import { expect, it } from 'vitest';
import { findNameProblem, toAppName } from './new-app-name';

it.each([
  ['Rain check', 'rain-check'],
  ["  Zoë's   Café! ", 'zoe-s-cafe'],
  ['PR #2 (work)', 'pr-2-work'],
  ['../secrets', 'secrets'],
])('makes a name from "%s"', (typed, name) => {
  expect(toAppName(typed)).toBe(name);
  expect(findNameProblem(name)).toBeUndefined();
});

it.each(['', '!!!', '3D viewer', '天気'])('says why "%s" does not work', (typed) => {
  expect(findNameProblem(toAppName(typed))).toContain('Start the name with a letter');
});

it('says when a name is too long', () => {
  expect(findNameProblem(toAppName('x'.repeat(64)))).toBeUndefined();
  expect(findNameProblem(toAppName('x'.repeat(65)))).toBe('That name is too long.');
});
