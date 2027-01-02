const RETRY_MS = 600_000;
const LOOK_AT_CLOCK_MS = 60_000;

const runCheck = async (check: () => Promise<number>): Promise<number> => {
  try {
    return await check();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Couldn't check the news: ${reason}\n`);
    return RETRY_MS;
  }
};

/**
 * Runs `check` again and again, one at a time. It gives the milliseconds to wait each time. Returns
 * a function that runs it straight away, and resolves when that's done.
 */
export const checkForever = (check: () => Promise<number>): (() => Promise<void>) => {
  let dueAt = 0;
  let wake = (): void => undefined;
  let waiting: (() => void)[] = [];

  /** Timers can stop while the computer sleeps, so one long timer could end late. */
  const waitUntilDue = async (): Promise<void> => {
    while (Date.now() < dueAt) {
      await new Promise<void>((resolve) => {
        wake = resolve;
        setTimeout(resolve, Math.min(dueAt - Date.now(), LOOK_AT_CLOCK_MS));
      });
    }
  };

  const run = async (): Promise<never> => {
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
