import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createTimerService } from './timer-service.js';
import { pause, reset, start } from './timer.js';

const MINUTE_MS = 60_000;

let data;
let offtab;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 27, 12) });
  data = new Map();
  offtab = {
    getAppConfig: async () => ({
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      startsBreaks: true,
    }),
    getData: vi.fn(async (key) => JSON.parse(data.get(key) ?? 'null')),
    setData: async (key, value) => void data.set(key, JSON.stringify(value)),
    setBadge: vi.fn(async () => undefined),
    notify: vi.fn(async () => undefined),
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const FOCUS_DONE = { title: 'Focus done', body: 'Take a 5-minute break.' };
const BREAK_OVER = { title: 'Break over', body: 'Time to focus.' };

it('notifies once at the end of each session', async () => {
  await createTimerService(offtab).act(start);
  await vi.advanceTimersByTimeAsync(25 * MINUTE_MS - 1);
  expect(offtab.notify).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(MINUTE_MS);
  expect(offtab.notify.mock.calls).toEqual([[FOCUS_DONE]]);
  await vi.advanceTimersByTimeAsync(60 * MINUTE_MS);
  expect(offtab.notify.mock.calls).toEqual([[FOCUS_DONE], [BREAK_OVER]]);
  expect(vi.getTimerCount()).toBe(0);
});

it('shows the minutes left in the badge while it runs', async () => {
  const { act } = createTimerService(offtab);
  await act(start);
  await vi.advanceTimersByTimeAsync(7 * MINUTE_MS + 1);
  expect(offtab.setBadge).toHaveBeenLastCalledWith('17m');
  await vi.advanceTimersByTimeAsync(17 * MINUTE_MS);
  expect(offtab.setBadge).toHaveBeenLastCalledWith('<1m');
  await act(pause);
  expect(offtab.setBadge).toHaveBeenLastCalledWith(0);
});

it('sends nothing after a pause or reset', async () => {
  const { act } = createTimerService(offtab);
  for (const stop of [pause, reset]) {
    await act(start);
    await act(stop);
    expect(vi.getTimerCount()).toBe(0);
  }
  await vi.advanceTimersByTimeAsync(60 * MINUTE_MS);
  expect(offtab.notify).not.toHaveBeenCalled();
});

it('carries on after a restart, and catches up with what ended meanwhile', async () => {
  await createTimerService(offtab).act(start);
  vi.clearAllTimers();
  vi.setSystemTime(Date.now() + 20 * MINUTE_MS);
  await createTimerService(offtab).wake();
  expect(offtab.notify).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(5 * MINUTE_MS + 1);
  expect(offtab.notify.mock.calls).toEqual([[FOCUS_DONE]]);

  vi.clearAllTimers();
  vi.setSystemTime(Date.now() + 60 * MINUTE_MS);
  await createTimerService(offtab).wake();
  expect(offtab.notify.mock.calls).toEqual([[FOCUS_DONE], [BREAK_OVER]]);
});

it('does one thing at a time', async () => {
  const { act } = createTimerService(offtab);
  const [started, paused] = await Promise.all([act(start), act(pause)]);
  expect([started.state, paused.state]).toEqual(['running', 'paused']);
});

it('logs a failure and tries again', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  await createTimerService(offtab).act(start);
  offtab.getData.mockRejectedValueOnce(new Error('Offtab is busy.'));
  await vi.advanceTimersByTimeAsync(1);
  expect(log.mock.calls).toEqual([["Couldn't update the timer: Offtab is busy.\n"]]);
  await vi.advanceTimersByTimeAsync(26 * MINUTE_MS);
  expect(offtab.notify.mock.calls).toEqual([[FOCUS_DONE]]);
});

it('carries on when a notification is refused', async () => {
  const log = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  offtab.notify.mockRejectedValue(new Error('Notifications are off.'));
  const { act } = createTimerService(offtab);
  await act(start);
  vi.clearAllTimers();
  vi.setSystemTime(Date.now() + 25 * MINUTE_MS);
  expect(await act((timer) => timer)).toMatchObject({ session: 'shortBreak', state: 'running' });
  expect(log.mock.calls).toEqual([["Couldn't send a notification: Notifications are off.\n"]]);
});
