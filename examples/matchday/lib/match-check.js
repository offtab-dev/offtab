import { findAlerts } from './find-alerts.js';

const HOUR_MS = 3_600_000;
const CHECK_OFTEN_MS = 120_000;
/** 65 minutes, so longer than the earliest "starting soon" alert. */
const WATCH_BEFORE_MS = 3_900_000;
/** 4 hours: long enough for any match to finish. After that, its alerts are old news. */
const WATCH_AFTER_MS = 14_400_000;

const SAVED_KEY = 'matches';

/** How long to wait before the next check. */
const chooseDelay = (watched, kickOffs, { now, speed }) => {
  if (watched.some(({ status }) => status !== 'finished')) return CHECK_OFTEN_MS / speed;
  const untilNext = kickOffs
    .map((kickOff) => kickOff - WATCH_BEFORE_MS - now)
    .filter((wait) => wait > 0);
  return Math.min(HOUR_MS, ...untilNext);
};

/** A failure only goes in the log, such as when the user has turned off notifications. */
const sendAlert = async (notify, { title, body }) => {
  try {
    await notify({ title, body });
  } catch (error) {
    process.stderr.write(`Couldn't send an alert: ${error.message}\n`);
  }
};

/**
 * Makes a function that checks the followed team's matches and sends what's new. It gives the
 * milliseconds to wait before the next check.
 */
export const createMatchCheck =
  ({ pickSource, getAppConfig, getData, setData, setBadge, notify, now = Date.now }) =>
  async () => {
    const settings = await getAppConfig();
    const { source } = await pickSource();
    const fixtures = (await source.getFixtures()).filter(({ home, away }) =>
      [home.id, away.id].includes(settings.team),
    );
    const time = now();
    const watched = fixtures.filter(({ kickOff }) => {
      const wait = Date.parse(kickOff) - time;
      return wait <= WATCH_BEFORE_MS && wait >= -WATCH_AFTER_MS;
    });

    const saved = (await getData(SAVED_KEY)) ?? {};
    const results = watched.map((fixture) => ({
      id: fixture.id,
      ...findAlerts(fixture, saved[fixture.id], settings, time),
    }));
    // Saved before sending, so that nothing is sent twice if this stops halfway.
    await setData(SAVED_KEY, Object.fromEntries(results.map(({ id, seen }) => [id, seen])));
    await setBadge(watched.some(({ status }) => status === 'live') ? 'Live' : 0);
    for (const alert of results.flatMap(({ alerts }) => alerts)) await sendAlert(notify, alert);

    const kickOffs = fixtures.map(({ kickOff }) => Date.parse(kickOff));
    return chooseDelay(watched, kickOffs, { now: time, speed: source.speed });
  };
