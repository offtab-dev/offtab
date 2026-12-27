import { expect, it } from 'vitest';
import type { AppSummary } from '../shared/app-summary';
import { createBadges } from './badges';

const listOf = (isEnabled: boolean) => () => [{ name: 'hello', isEnabled } as AppSummary];

it.each([
  [3, 3],
  [2.9, 2],
  [0.5, undefined],
  [0, undefined],
  [-1, undefined],
])('turns the count %d into the badge %s', (count, badge) => {
  const badges = createBadges({ list: listOf(true) });
  badges.set('hello', 1);
  badges.set('hello', count);
  expect(badges.getAll().get('hello')).toBe(badge);
});

it("refuses an app that's off", () => {
  const badges = createBadges({ list: listOf(false) });
  expect(() => {
    badges.set('hello', 1);
  }).toThrow("isn't on");
});
