import { Card } from '@offtab/app-sdk';
import { isWet } from '../../lib/find-rain.js';
import { describeForecast, formatAge, formatTime } from './describe-forecast.ts';
import type { Hour, Results } from './umbrella-api.ts';

interface HourColumnProps {
  readonly hour: Hour;
  readonly timeZone: string;
}

const HourColumn = ({ hour, timeZone }: HourColumnProps) => {
  const { startsAt, chance, millimetres, isSnow } = hour;
  const isRainy = isWet(hour);
  return (
    <li className="flex min-w-0 flex-col items-center gap-1.5 text-xs">
      <span>{formatTime(startsAt, timeZone)}</span>
      <span
        aria-hidden="true"
        className="flex h-24 w-full items-end overflow-hidden rounded-md bg-control"
      >
        <span
          className={`w-full ${isRainy ? 'bg-accent' : 'bg-muted/50'}`}
          style={{ height: `${String(chance)}%` }}
        />
      </span>
      <span className={`font-semibold ${isRainy ? '' : 'text-muted'}`}>{chance}%</span>
      <span className="text-muted">{isSnow ? 'Snow' : `${String(millimetres)} mm`}</span>
    </li>
  );
};

const Credit = ({ age }: { readonly age: string | undefined }) => (
  <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted">
    <span>{age !== undefined && `Checked ${age}`}</span>
    <a
      href="https://open-meteo.com/"
      target="_blank"
      rel="noreferrer"
      className="font-medium text-accent-text"
    >
      Weather data by Open-Meteo.com
    </a>
  </div>
);

interface NoticeProps {
  readonly problem: string;
  /** When the forecast is from, or `undefined` if there isn't one. */
  readonly time?: string;
}

/** Says why there's no new forecast. */
export const Notice = ({ problem, time }: NoticeProps) => (
  <p role="status" className="rounded-lg bg-panel px-4 py-3">
    {problem}
    {time !== undefined && ` This forecast is from ${time}.`}
  </p>
);

interface ForecastProps {
  readonly results: Results;
  readonly problem: string | undefined;
}

/** When it will rain, and the chance for each hour. */
export const Forecast = ({ results, problem }: ForecastProps) => {
  const { place, timeZone, hours, checkedAt } = results;
  const hasForecast = hours.length > 0;
  if (!hasForecast || place === null || timeZone === null || checkedAt === null) {
    return problem !== undefined && <Notice problem={problem} />;
  }
  const now = Date.now();
  const { title, details } = describeForecast(results, place, timeZone, now);
  const age = problem === undefined ? formatAge(checkedAt, now) : undefined;
  return (
    <section aria-label="Forecast" className="flex flex-col gap-3">
      {problem !== undefined && <Notice problem={problem} time={formatTime(checkedAt, timeZone)} />}
      <Card className="@container px-6! pt-7! pb-6!">
        <h2 className="text-[28px] leading-tight font-bold">{title}</h2>
        <p className="mt-1.5 text-muted">{details}</p>
        <ul
          aria-label="Chance of rain by hour"
          className="mt-7 grid grid-cols-6 gap-x-2 gap-y-5 @2xl:grid-cols-12"
        >
          {hours.map((hour) => (
            <HourColumn key={hour.startsAt} hour={hour} timeZone={timeZone} />
          ))}
        </ul>
      </Card>
      <Credit age={age} />
    </section>
  );
};
