import { describe, expect, it } from 'vitest';
import { formatKickOff } from './format-time.ts';

const DECEMBER = 11;
const kickOffOn = (day: number): string => new Date(2026, DECEMBER, day, 20, 15).toISOString();

describe('formatKickOff', () => {
  it.each([
    [1, 'Tues 1st Dec - 20:15'],
    [2, 'Wed 2nd Dec - 20:15'],
    [3, 'Thurs 3rd Dec - 20:15'],
    [11, 'Fri 11th Dec - 20:15'],
    [29, 'Tues 29th Dec - 20:15'],
  ])('writes day %i of the month', (day, text) => {
    expect(formatKickOff(kickOffOn(day))).toBe(text);
  });

  it('says when a match has no date yet', () => {
    expect(formatKickOff(null)).toBe('Date to be confirmed');
  });
});
