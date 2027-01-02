/** Open-Meteo is free for non-commercial use, and needs no key. See https://open-meteo.com/en/terms. */
const API = 'https://api.open-meteo.com/v1/forecast';
const FIELDS = ['precipitation', 'precipitation_probability', 'weather_code'];
/** More than the page shows, so there's still a forecast after hours without the internet. */
const HOURS = 24;
const TIMEOUT_MS = 15_000;
const MS_PER_SECOND = 1000;
const HOUR_MS = 3_600_000;

/** Each `weather_code` for snow. */
const SNOW = {
  71: 'light snow',
  73: 'snow',
  75: 'heavy snow',
  77: 'snow grains',
  85: 'snow showers',
  86: 'heavy snow showers',
};

/**
 * @typedef {object} Hour
 * @property {number} startsAt In milliseconds since 1970.
 * @property {number} chance Of rain or snow, in per cent.
 * @property {number} millimetres Of rain, or of melted snow.
 * @property {boolean} isSnow
 *
 * @typedef {object} Forecast
 * @property {string} timeZone The place's own, such as `Europe/London`.
 * @property {Hour[]} hours Oldest first.
 */

const createUrl = ({ latitude, longitude }) => {
  const query = new URLSearchParams({
    latitude,
    longitude,
    hourly: FIELDS.join(','),
    forecast_hours: HOURS,
    timeformat: 'unixtime',
    timezone: 'auto',
  });
  return `${API}?${query}`;
};

const send = async (place) => {
  try {
    return await fetch(createUrl(place), {
      headers: { 'User-Agent': 'umbrella-example/1.0' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error("Couldn't reach Open-Meteo.", { cause: error });
  }
};

/** A figure can be missing, which counts as no rain. */
const readHours = ({ time, ...fields }) => {
  const [millimetres, chances, codes] = FIELDS.map((field) => fields[field]);
  return time.map((endsAt, index) => ({
    // Each figure is for the hour before its time.
    startsAt: endsAt * MS_PER_SECOND - HOUR_MS,
    chance: chances[index] ?? 0,
    millimetres: millimetres[index] ?? 0,
    isSnow: Object.hasOwn(SNOW, codes[index]),
  }));
};

const readAnswer = ({ timezone, hourly }) => {
  const hours = readHours(hourly);
  const isComplete = hours.length > 0 && hours.every(({ startsAt }) => Number.isFinite(startsAt));
  if (!isComplete || typeof timezone !== 'string') throw new Error('Something is missing.');
  return { timeZone: timezone, hours };
};

/**
 * The next day's forecast for a place, hour by hour.
 *
 * @param {{ latitude: number, longitude: number }} place
 * @returns {Promise<Forecast>}
 */
export const getForecast = async (place) => {
  const response = await send(place);
  if (!response.ok) throw new Error(`Open-Meteo answered with an error (${response.status}).`);
  try {
    return readAnswer(await response.json());
  } catch (error) {
    throw new Error("Umbrella can't read Open-Meteo's answer.", { cause: error });
  }
};
