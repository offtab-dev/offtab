import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const HOUR_MS = 3_600_000;
const SECOND_MS = 1000;
const HOURS = 24;
const WET_HOURS = 3;

const TOWN = {
  name: 'Liverpool',
  latitude: 53.41,
  longitude: -2.98,
  feature_code: 'PPL',
  admin1: 'England',
  country: 'United Kingdom',
};
const TOWNS = [TOWN, { ...TOWN, admin1: 'New York', country: 'United States', latitude: 43.11 }];

/** Each figure is for the hour before its time, as Open-Meteo's are. */
const createForecast = (rainStartsAt: number) => {
  const firstHour = Math.floor(Date.now() / HOUR_MS) * HOUR_MS;
  const hours = Array.from({ length: HOURS }, (_, index) => firstHour + index * HOUR_MS);
  const isWet = (hour: number): boolean =>
    hour >= rainStartsAt && hour < rainStartsAt + WET_HOURS * HOUR_MS;
  return {
    timezone: 'Europe/London',
    hourly: {
      time: hours.map((hour) => (hour + HOUR_MS) / SECOND_MS),
      precipitation: hours.map((hour) => (isWet(hour) ? 0.4 : 0)),
      precipitation_probability: hours.map((hour) => (isWet(hour) ? 70 : 5)),
      weather_code: hours.map((hour) => (isWet(hour) ? 61 : 3)),
    },
  };
};

/** Answers in place of Open-Meteo, with rain from `rainStartsAt`. */
export const startWeatherSite = async (rainStartsAt: number) => {
  const requested: string[] = [];
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '', 'http://127.0.0.1');
    requested.push(pathname);
    const answer = pathname === '/v1/search' ? { results: TOWNS } : createForecast(rainStartsAt);
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify(answer));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const stop = (): void => {
    server.closeAllConnections();
    server.close();
  };
  return { url: `http://127.0.0.1:${String(port)}`, requested, stop };
};
