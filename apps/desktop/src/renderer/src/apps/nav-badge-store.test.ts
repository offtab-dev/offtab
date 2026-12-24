import { expect, it } from 'vitest';
import { useNavBadgeStore } from './nav-badge-store';

it.each([
  [3, 3],
  [2.9, 2],
  [0, undefined],
  [-1, undefined],
  [Number.NaN, undefined],
])('turns the count %d into the badge %s', (count, badge) => {
  const { setBadge } = useNavBadgeStore.getState();
  setBadge('hello', 1);
  setBadge('hello', count);
  expect(useNavBadgeStore.getState().badges.get('hello')).toBe(badge);
});
