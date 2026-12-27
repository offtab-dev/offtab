import { expect, it } from 'vitest';
import { catchUp, choose, describe, NEW_TIMER, pause, reset, skip, start } from './timer.js';

const MINUTE_MS = 60_000;
const NOON = new Date(2026, 11, 27, 12).getTime();
const SETTINGS = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  startsBreaks: true,
};
const at = (minutes) => NOON + minutes * MINUTE_MS;

it('keeps the time left while paused', () => {
  const running = start(NEW_TIMER, SETTINGS, at(0));
  expect(describe(running, SETTINGS, at(10))).toMatchObject({
    state: 'running',
    msLeft: 15 * MINUTE_MS,
    endsAt: at(25),
  });
  const paused = pause(running, SETTINGS, at(10));
  expect(describe(paused, SETTINGS, at(60))).toMatchObject({
    state: 'paused',
    msLeft: 15 * MINUTE_MS,
    endsAt: null,
  });
  const resumed = start(paused, SETTINGS, at(60));
  expect(describe(resumed, SETTINGS, at(60)).endsAt).toBe(at(75));
});

it('changes nothing when it is started or paused twice', () => {
  const running = start(NEW_TIMER, SETTINGS, at(0));
  expect(start(running, SETTINGS, at(5))).toEqual(running);
  const paused = pause(running, SETTINGS, at(5));
  expect(pause(paused, SETTINGS, at(9))).toEqual(paused);
  expect(pause(NEW_TIMER, SETTINGS, at(0))).toEqual(NEW_TIMER);
});

it('has a long break after every fourth focus session', () => {
  let timer = NEW_TIMER;
  const sessions = Array.from({ length: 9 }, () => {
    timer = skip(timer, SETTINGS, at(0));
    return timer.session;
  });
  const { focusDone } = timer;
  const pair = ['shortBreak', 'focus'];
  expect(sessions).toEqual([...pair, ...pair, ...pair, 'longBreak', 'focus', 'shortBreak']);
  expect(focusDone).toBe(1);
});

it('starts a break by itself, but never a focus session', () => {
  const focus = start(NEW_TIMER, SETTINGS, at(0));
  const { timer, finished } = catchUp(focus, SETTINGS, at(26));
  expect(finished).toBe('focus');
  // From when the focus session ended, not from when that was noticed.
  expect(describe(timer, SETTINGS, at(26))).toMatchObject({
    session: 'shortBreak',
    endsAt: at(30),
  });
  const later = catchUp(focus, SETTINGS, at(600));
  expect(later.finished).toBe('shortBreak');
  expect(describe(later.timer, SETTINGS, at(600))).toMatchObject({
    session: 'focus',
    state: 'ready',
  });

  const waits = { ...SETTINGS, startsBreaks: false };
  expect(catchUp(focus, waits, at(600)).timer).toMatchObject({ session: 'shortBreak', run: null });
});

it("counts today's finished focus sessions", () => {
  const todayAt = (timer, now) => describe(timer, SETTINGS, now).today;
  const { timer } = catchUp(start(NEW_TIMER, SETTINGS, at(0)), SETTINGS, at(25));
  expect(todayAt(timer, at(25))).toEqual({ sessions: 1, minutes: 25 });
  const skipped = skip(choose('focus')(timer), SETTINGS, at(26));
  expect(todayAt(skipped, at(26))).toEqual({ sessions: 1, minutes: 25 });
  const second = start(choose('focus')(timer), SETTINGS, at(30));
  expect(todayAt(catchUp(second, SETTINGS, at(55)).timer, at(55))).toEqual({
    sessions: 2,
    minutes: 50,
  });
  expect(todayAt(timer, at(24 * 60))).toEqual({ sessions: 0, minutes: 0 });
});

it('uses a changed length from the next start', () => {
  const longer = { ...SETTINGS, focusMinutes: 50 };
  const running = start(NEW_TIMER, SETTINGS, at(0));
  expect(describe(running, longer, at(0)).msLeft).toBe(25 * MINUTE_MS);
  expect(describe(reset(running), longer, at(0)).msLeft).toBe(50 * MINUTE_MS);
});
