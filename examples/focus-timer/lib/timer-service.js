import { catchUp, describe, NEW_TIMER } from './timer.js';

const MS_PER_MINUTE = 60_000;
const SAVED_KEY = 'timer';

const createNotification = (finished, { session, minutes }) => {
  if (finished !== 'focus') return { title: 'Break over', body: 'Time to focus.' };
  return { title: 'Focus done', body: `Take a ${minutes[session]}-minute break.` };
};

/** Minutes left, such as `18m`. 0 clears it. */
const createBadge = ({ state, msLeft }) => {
  if (state !== 'running') return 0;
  if (msLeft < MS_PER_MINUTE) return '<1m';
  return `${Math.floor(msLeft / MS_PER_MINUTE)}m`;
};

/** A failure only goes in the log, such as when the user has turned off notifications. */
const sendNotification = async (offtab, notification) => {
  try {
    await offtab.notify(notification);
  } catch (error) {
    process.stderr.write(`Couldn't send a notification: ${error.message}\n`);
  }
};

/** `finished` is the session that has just ended, or `null`. `next` is the timer after it. */
const tellOfftab = async (offtab, { shown, finished, next }) => {
  await offtab.setBadge(createBadge(shown));
  if (finished) await sendNotification(offtab, createNotification(finished, next));
};

/**
 * Keeps the timer in Offtab's data store, so it's still there after a restart. `act` changes it with
 * one of the functions in `timer.js`, and gives what the page shows.
 */
export const createTimerService = (offtab) => {
  let timeout;
  let lastAct;

  const wakeIn = (delay) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => void wake(), delay);
  };

  const update = async (action) => {
    const settings = await offtab.getAppConfig();
    const saved = (await offtab.getData(SAVED_KEY)) ?? NEW_TIMER;
    const now = Date.now();
    const { timer, finished } = catchUp(saved, settings, now);
    const changed = action(timer, settings, now);
    const shown = describe(changed, settings, now);

    // Saved before notifying, so that nothing is sent twice if this stops halfway.
    if (changed !== saved) await offtab.setData(SAVED_KEY, changed);
    clearTimeout(timeout);
    // When the badge changes, or the session ends. This also looks at the clock every minute, as
    // timers can stop while the computer sleeps.
    if (shown.state === 'running') wakeIn((shown.msLeft % MS_PER_MINUTE) + 1);
    await tellOfftab(offtab, { shown, finished, next: describe(timer, settings, now) });
    return shown;
  };

  /** One at a time, so that two can't change the same saved timer. */
  const act = (action) => {
    const previous = lastAct;
    const run = async () => {
      await previous;
      return update(action);
    };
    const result = run();
    lastAct = Promise.allSettled([result]);
    return result;
  };

  /** Carries on with a session that was running, such as after a restart. */
  const wake = async () => {
    // In case this fails. If it works, it sets the right time.
    wakeIn(MS_PER_MINUTE);
    try {
      await act((timer) => timer);
    } catch (error) {
      process.stderr.write(`Couldn't update the timer: ${error.message}\n`);
    }
  };

  return { act, wake };
};
