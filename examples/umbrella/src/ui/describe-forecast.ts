import { nameTown } from './find-towns.ts';
import type { Results } from './umbrella-api.ts';

const MINUTE_MS = 60_000;
const MINUTES = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

/** Such as `15:00`, in the town's time zone. */
export const formatTime = (time: number, timeZone: string): string =>
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(time);

/** Such as `4 minutes ago`. */
export const formatAge = (time: number, now: number): string =>
  MINUTES.format(-Math.floor((now - time) / MINUTE_MS), 'minute');

type Town = NonNullable<Results['place']>;
type Rain = NonNullable<Results['rain']>;

/** The forecast in two lines. */
interface Summary {
  readonly title: string;
  readonly details: string;
}

const describeRain = (rain: Rain, place: Town, timeZone: string, now: number): Summary => {
  const town = nameTown(place);
  const hasStarted = rain.startsAt <= now;
  const title = hasStarted ? 'Rain now' : `Rain from about ${formatTime(rain.startsAt, timeZone)}`;
  if (rain.endsAt === null) return { title, details: town };
  return { title, details: `Until about ${formatTime(rain.endsAt, timeZone)} in ${town}` };
};

/** The hours run out if the computer has been offline for a while. */
const describeDry = (hourCount: number, place: Town): Summary => {
  const time = hourCount === 1 ? 'hour' : `${String(hourCount)} hours`;
  return { title: `No rain in the next ${time}`, details: nameTown(place) };
};

export const describeForecast = (
  { hours, rain }: Results,
  place: Town,
  timeZone: string,
  now: number,
): Summary => {
  if (rain === null) return describeDry(hours.length, place);
  return describeRain(rain, place, timeZone, now);
};
