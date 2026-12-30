import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { expect, it } from 'vitest';
import { findNameProblem, toAppName } from './new-app-name';

const isAllowed = (name: string): boolean => manifestSchema.shape.name.safeParse(name).success;

it.each([
  ['Rain check', 'rain-check'],
  ["  Zoë's   Café! ", 'zoe-s-cafe'],
  ['PR #2 (work)', 'pr-2-work'],
  ['../secrets', 'secrets'],
])('makes a name from "%s"', (typed, name) => {
  expect(toAppName(typed)).toBe(name);
  expect(findNameProblem(name)).toBeUndefined();
  expect(isAllowed(name)).toBe(true);
});

it.each(['', '!!!', '3D viewer', '天気'])('says why "%s" does not work', (typed) => {
  expect(findNameProblem(toAppName(typed))).toContain('Start the name with a letter');
});

it('says when a name is too long', () => {
  const longest = 'x'.repeat(64);
  expect(findNameProblem(longest)).toBeUndefined();
  expect(isAllowed(longest)).toBe(true);
  expect(findNameProblem(`${longest}x`)).toBe('That name is too long.');
  expect(isAllowed(`${longest}x`)).toBe(false);
});
