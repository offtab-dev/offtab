import { expect, it } from 'vitest';
import { APP_COLORS, pickAppColor } from './app-colors';

const MIN_CONTRAST = 4.5;

/** As WCAG defines it. */
const luminanceOf = (hex: string): number => {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrastOf = (background: string, icon: string): number => {
  const [lower = 0, higher = 0] = [luminanceOf(background), luminanceOf(icon)].toSorted(
    (one, two) => one - two,
  );
  return (higher + 0.05) / (lower + 0.05);
};

it.each(Object.entries(APP_COLORS))('shows the icon clearly on %s', (_, { background, icon }) => {
  expect(contrastOf(background, icon)).toBeGreaterThanOrEqual(MIN_CONTRAST);
});

it('gives a name the same colour every time, and uses every colour', () => {
  // Written down, so a change to the list or the sum can't change people's apps unnoticed.
  expect(['matchday', 'notes', 'rain-check'].map(pickAppColor)).toEqual(['lime', 'blue', 'pink']);
  const names = Array.from({ length: 200 }, (_, index) => `app-${String(index)}`);
  expect(new Set(names.map(pickAppColor)).size).toBe(Object.keys(APP_COLORS).length);
});
