import { LayoutGrid, Trophy } from 'lucide-react';
import { expect, it } from 'vitest';
import { findLucideIcon } from './find-lucide-icon';

it('finds icons by their current and old names', () => {
  expect(findLucideIcon('Trophy')).toBe(Trophy);
  expect(findLucideIcon('Smile')).toBe(findLucideIcon('FaceSlightlySmiling'));
  expect(findLucideIcon('Smile')).not.toBe(LayoutGrid);
});

it.each(['NoSuchIcon', 'createLucideIcon', 'icons', 'constructor'])(
  'falls back to a plain icon for %s',
  (name) => {
    expect(findLucideIcon(name)).toBe(LayoutGrid);
  },
);
