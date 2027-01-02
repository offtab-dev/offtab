const RETRY_MS = 300_000;
const LOOK_AT_CLOCK_MS = 60_000;

const runCheck = async (check) => {
  try {
    return await check();
  } catch (error) {
    process.stderr.write(`Couldn't check the forecast: ${error.message}\n`);
    return RETRY_MS;
  }
};

/**
 * Runs `check` again and again, one at a time. It gives the milliseconds to wait each time. Returns
 * a function that runs it straight away, and resolves when that's done.
 */
export const checkForever = (check) => {
  let dueAt;
  let wake = () => undefined;
  let waiting = [];

  /** Timers can stop while the computer sleeps, so one long timer could end late. */
  const waitUntilDue = async () => {
    while (Date.now() < dueAt) {
      await new Promise((resolve) => {
        wake = resolve;
        setTimeout(resolve, Math.min(dueAt - Date.now(), LOOK_AT_CLOCK_MS));
      });
    }
  };

  const run = async () => {
    for (;;) {
      dueAt = Infinity;
      const answered = waiting;
      waiting = [];
      const delay = await runCheck(check);
      for (const resolve of answered) resolve();
      // Already past if someone asked during the check, as it may have read the old settings.
      dueAt = Math.min(dueAt, Date.now() + delay);
      await waitUntilDue();
    }
  };
  void run();

  return () =>
    new Promise((resolve) => {
      waiting.push(resolve);
      dueAt = 0;
      wake();
    });
};
