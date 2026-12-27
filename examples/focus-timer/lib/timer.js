/**
 * The rules of the timer. Each function takes the timer and gives a changed copy.
 *
 * @typedef {'focus' | 'shortBreak' | 'longBreak'} Session
 *
 * @typedef {object} Timer
 * @property {Session} session
 * @property {number} focusDone Focus sessions since the last long break.
 * @property {{ lengthMs: number, endsAt?: number, msLeft?: number } | null} run `null` until the
 *   session starts. It has `endsAt` while it's running, and `msLeft` while it's paused.
 * @property {{ day: string, sessions: number, minutes: number }} today Focus sessions that ended on
 *   `day`.
 */

const MS_PER_MINUTE = 60_000;

/** @type {Timer} */
export const NEW_TIMER = {
  session: 'focus',
  focusDone: 0,
  run: null,
  today: { day: '', sessions: 0, minutes: 0 },
};

const getMinutes = (session, settings) => settings[`${session}Minutes`];

/** The user's own day, not UTC's. */
const getToday = ({ today }, now) => {
  const day = new Date(now).toDateString();
  return today.day === day ? today : { day, sessions: 0, minutes: 0 };
};

const getMsLeft = ({ endsAt, msLeft }, now) => msLeft ?? Math.max(0, endsAt - now);

export const start = (timer, settings, now) => {
  const lengthMs = getMinutes(timer.session, settings) * MS_PER_MINUTE;
  const run = timer.run ?? { lengthMs, msLeft: lengthMs };
  return { ...timer, run: { lengthMs: run.lengthMs, endsAt: now + getMsLeft(run, now) } };
};

export const pause = (timer, settings, now) => {
  if (!timer.run) return timer;
  const { lengthMs } = timer.run;
  return { ...timer, run: { lengthMs, msLeft: getMsLeft(timer.run, now) } };
};

export const reset = (timer) => ({ ...timer, run: null });

export const choose = (session) => (timer) => ({ ...timer, session, run: null });

const findNext = ({ session, focusDone }, { sessionsBeforeLongBreak }) => {
  if (session === 'longBreak') return { session: 'focus', focusDone: 0 };
  if (session === 'shortBreak') return { session: 'focus', focusDone };
  const isSetDone = focusDone + 1 >= sessionsBeforeLongBreak;
  return { session: isSetDone ? 'longBreak' : 'shortBreak', focusDone: focusDone + 1 };
};

/** Goes to the next session. A skipped focus session isn't added to today's. */
export const skip = (timer, settings, now) => {
  const next = { ...timer, ...findNext(timer, settings), run: null };
  if (next.session === 'focus' || !settings.startsBreaks) return next;
  return start(next, settings, now);
};

const finish = (timer, settings) => {
  const { endsAt, lengthMs } = timer.run;
  const next = skip(timer, settings, endsAt);
  if (timer.session !== 'focus') return next;
  const { day, sessions, minutes } = getToday(timer, endsAt);
  const today = { day, sessions: sessions + 1, minutes: minutes + lengthMs / MS_PER_MINUTE };
  return { ...next, today };
};

/**
 * Finishes what has ended by now. That can be a session and the break after it, if the computer was
 * asleep. `finished` is the last one, or `null`.
 */
export const catchUp = (timer, settings, now) => {
  let current = timer;
  let finished = null;
  while (current.run?.endsAt <= now) {
    finished = current.session;
    current = finish(current, settings);
  }
  return { timer: current, finished };
};

const getState = ({ run }) => {
  if (!run) return 'ready';
  return run.endsAt === undefined ? 'paused' : 'running';
};

/** What the page shows. */
export const describe = (timer, settings, now) => {
  const { session, run } = timer;
  const { focusMinutes, shortBreakMinutes, longBreakMinutes, sessionsBeforeLongBreak } = settings;
  const lengthMs = run?.lengthMs ?? getMinutes(session, settings) * MS_PER_MINUTE;
  const { sessions, minutes } = getToday(timer, now);
  return {
    session,
    state: getState(timer),
    lengthMs,
    msLeft: run ? getMsLeft(run, now) : lengthMs,
    endsAt: run?.endsAt ?? null,
    // The user can lower the number of sessions partway through.
    focusDone: Math.min(timer.focusDone, sessionsBeforeLongBreak),
    sessionsBeforeLongBreak,
    minutes: { focus: focusMinutes, shortBreak: shortBreakMinutes, longBreak: longBreakMinutes },
    today: { sessions, minutes },
  };
};
