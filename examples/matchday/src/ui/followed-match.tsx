import { Card } from '@offtab/app-sdk';
import { formatDay } from './format-time.ts';
import { Crest, middleOf } from './match-list.tsx';
import type { Fixture } from './matchday-api.ts';
import { listScorers } from './sort-matches.ts';
import type { Settings } from './use-matchday.ts';

const StatusLabel = ({ match }: { readonly match: Fixture }) => {
  if (match.status === 'live') {
    return (
      <span className="rounded-full bg-ok px-1.5 text-[10px] leading-4.5 font-bold tracking-wide text-bg">
        LIVE {match.minute}′
      </span>
    );
  }
  return (
    <span className="font-semibold">
      {match.status === 'finished' ? 'Full time' : 'Next match'}
    </span>
  );
};

const detailsOf = (match: Fixture, settings: Settings): string => {
  const { name } = match.home.id === settings.team ? match.home : match.away;
  const { startingSoon, kickOff, goals, fullTime } = settings;
  const hasAlerts = [startingSoon, kickOff, goals, fullTime].includes(true);
  const details = [`Following ${name}`];
  if (match.gameweek !== null) details.push(`gameweek ${String(match.gameweek)}`);
  if (match.status === 'scheduled') details.push(formatDay(match.kickOff));
  return [...details, hasAlerts ? 'alerts on' : 'alerts off'].join(' · ');
};

const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_--spacing(24)_minmax(0,1fr)] gap-5';

interface FollowedMatchProps {
  readonly match: Fixture;
  readonly settings: Settings;
}

/** The followed team's match, large. */
export const FollowedMatch = ({ match, settings }: FollowedMatchProps) => (
  <Card role="region" aria-label="Your team" className="flex flex-col gap-3 border-accent! px-5!">
    <p className="flex items-center gap-2 text-xs text-muted">
      <StatusLabel match={match} />
      {detailsOf(match, settings)}
    </p>
    <div className={`${COLUMNS} items-center text-lg font-semibold`}>
      <span className="flex min-w-0 items-center justify-end gap-2.5">
        <span className="truncate">{match.home.name}</span>
        <Crest team={match.home} className="size-9 text-[11px]" />
      </span>
      <span className="text-center font-mono text-[28px] font-medium whitespace-nowrap">
        {middleOf(match)}
      </span>
      <span className="flex min-w-0 items-center gap-2.5">
        <Crest team={match.away} className="size-9 text-[11px]" />
        <span className="truncate">{match.away.name}</span>
      </span>
    </div>
    {match.goals.length > 0 && (
      <div className={`${COLUMNS} text-xs text-muted`}>
        <span className="text-right">{listScorers(match, 'home')}</span>
        <span />
        <span>{listScorers(match, 'away')}</span>
      </div>
    )}
  </Card>
);
