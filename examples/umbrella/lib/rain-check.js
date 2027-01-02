import { findAlert, findSpells } from './find-rain.js';
import { getForecast } from './forecast.js';

const HOUR_MS = 3_600_000;
const CHECK_MS = 1_800_000;
const HOURS_SHOWN = 12;
const SAVED_KEY = 'told';

/**
 * What the page shows.
 *
 * @typedef {object} Results
 * @property {{ name: string, area: string } | null} place
 * @property {string | null} timeZone The place's own.
 * @property {import('./forecast.js').Hour[]} hours The next 12, and the one it is now.
 * @property {{ startsAt: number, endsAt: number | null, chance: number } | null} rain The rain now,
 *   or the next in those hours. `endsAt` is `null` if it lasts longer than the forecast.
 * @property {number | null} checkedAt When Open-Meteo last answered, in milliseconds since 1970.
 * @property {string | null} problem Why the last check failed. The rest is from the one before.
 */

const NOTHING_KNOWN = { place: null, forecast: null, checkedAt: null, problem: null };

const keyOf = (place) => `${place.latitude},${place.longitude}`;

const formatTime = (time, timeZone) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(time);

/** What's left of the forecast. It may be hours old, without the internet. */
const lookAhead = (forecast, now) => {
  const hours = (forecast?.hours ?? []).filter(({ startsAt }) => startsAt + HOUR_MS > now);
  const shown = hours.slice(0, HOURS_SHOWN);
  const spells = findSpells(hours);
  const [next] = spells;
  const isShown = next !== undefined && next.startsAt <= shown.at(-1).startsAt;
  return { shown, spells, rain: isShown ? next : null };
};

/** Without its end, if the forecast stops first. */
const describeRain = (rain, { hours }) => {
  const isEndKnown = rain.endsAt <= hours.at(-1).startsAt;
  return { ...rain, endsAt: isEndKnown ? rain.endsAt : null };
};

/** Such as `15:00`, or `Rain` during it. 0 clears it. */
const createBadge = (rain, timeZone, now) => {
  if (!rain) return 0;
  return rain.startsAt <= now ? 'Rain' : formatTime(rain.startsAt, timeZone);
};

/** A failure only goes in the log, such as when the user has turned off notifications. */
const sendAlert = async (offtab, { startsAt, chance }, { place, forecast }) => {
  try {
    await offtab.notify({
      title: `Rain from about ${formatTime(startsAt, forecast.timeZone)}`,
      body: `${chance}% chance in ${place.name}.`,
    });
  } catch (error) {
    process.stderr.write(`Couldn't send an alert: ${error.message}\n`);
  }
};

/** Half an hour, or less if the rain starts or stops before then, so the badge changes on time. */
const chooseDelay = (rain, now) => {
  const changes = rain ? [rain.startsAt, rain.endsAt] : [];
  return Math.min(CHECK_MS, ...changes.map((time) => time - now).filter((wait) => wait > 0));
};

/**
 * Sets the badge, sends an alert if it's time, and gives the wait before the next check. Uses the
 * forecast there is, so alerts still come on time if the internet has gone.
 */
const tellUser = async (offtab, known, { hasAlerts, hoursBefore }) => {
  const now = Date.now();
  const { place, forecast } = known;
  const { spells, rain } = lookAhead(forecast, now);
  await offtab.setBadge(createBadge(rain, forecast?.timeZone, now));
  if (!forecast || !hasAlerts) return chooseDelay(rain, now);

  const key = keyOf(place);
  const saved = await offtab.getData(SAVED_KEY);
  const lastTold = saved?.key === key ? saved.told : null;
  const { alert, told } = findAlert(spells, lastTold, { now, hoursBefore });
  // Saved before sending, so that nothing is sent twice if this stops halfway.
  await offtab.setData(SAVED_KEY, { key, told });
  if (alert) await sendAlert(offtab, alert, known);
  return chooseDelay(rain, now);
};

/**
 * `check` gets the forecast, says if it will rain soon, and gives the milliseconds to wait before
 * the next one. Without a place it asks nothing. `getResults` gives what the last check found.
 */
export const createRainCheck = (offtab) => {
  let known = NOTHING_KNOWN;

  const update = async (place) => {
    // Another place's forecast is no use, even if this check fails.
    if (known.place && keyOf(known.place) !== keyOf(place)) known = NOTHING_KNOWN;
    known = { ...known, place };
    try {
      const forecast = await getForecast(place);
      known = { place, forecast, checkedAt: Date.now(), problem: null };
    } catch (error) {
      known = { ...known, problem: error.message };
    }
  };

  const check = async () => {
    const { place, ...settings } = await offtab.getAppConfig();
    if (!place) {
      known = NOTHING_KNOWN;
      await offtab.setBadge(0);
      return CHECK_MS;
    }
    await update(place);
    const delay = await tellUser(offtab, known, settings);
    if (known.problem !== null) throw new Error(known.problem);
    return delay;
  };

  /** @returns {Results} */
  const getResults = () => {
    const { place, forecast, checkedAt, problem } = known;
    const { shown, rain } = lookAhead(forecast, Date.now());
    return {
      place: place && { name: place.name, area: place.area },
      timeZone: forecast?.timeZone ?? null,
      hours: shown,
      rain: rain && describeRain(rain, forecast),
      checkedAt,
      problem,
    };
  };

  return { check, getResults };
};
