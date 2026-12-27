const RETRY_MS = 120_000;
const LOOK_AT_CLOCK_MS = 60_000;

const wait = (duration) =>
  new Promise((resolve) => {
    setTimeout(resolve, duration);
  });

/** Timers can stop while the computer sleeps, so one long timer could end late. */
const waitUntil = async (time) => {
  while (Date.now() < time) {
    await wait(Math.min(time - Date.now(), LOOK_AT_CLOCK_MS));
  }
};

const runCheck = async (check) => {
  try {
    return await check();
  } catch (error) {
    process.stderr.write(`Couldn't check for alerts: ${error.message}\n`);
    return RETRY_MS;
  }
};

/** Runs `check` again and again. It gives the milliseconds to wait each time. */
export const checkForever = async (check) => {
  for (;;) {
    const delay = await runCheck(check);
    await waitUntil(Date.now() + delay);
  }
};
