import { Card } from '@offtab/app-sdk';
import type { ReactNode } from 'react';
import { formatShortDay, formatTime } from './format-time.ts';
import type { Fixture, Team } from './matchday-api.ts';
import { isTeamIn } from './sort-matches.ts';
import type { MatchGroup } from './sort-matches.ts';

/** The team's three letters, in place of a badge that needs a licence. */
export const Crest = ({ team, className }: { readonly team: Team; readonly className: string }) => (
  <span
    aria-hidden
    className={`inline-flex shrink-0 items-center justify-center rounded-full bg-hover font-semibold text-muted ${className}`}
  >
    {team.shortName}
  </span>
);

/** The score, or the time of kick-off. */
export const middleOf = ({ status, kickOff, home, away }: Fixture): string => {
  if (status !== 'scheduled') return `${String(home.score)} – ${String(away.score)}`;
  return kickOff === null ? 'v' : formatTime(kickOff);
};

const StateLabel = ({ match }: { readonly match: Fixture }) => {
  if (match.status === 'live') {
    return <span className="font-semibold text-ok">{match.minute}′</span>;
  }
  if (match.status === 'finished') return 'FT';
  return match.kickOff !== null && formatShortDay(match.kickOff);
};

interface MatchRowProps {
  readonly match: Fixture;
  readonly isFollowed: boolean;
  readonly label: ReactNode;
}

const MatchRow = ({ match, isFollowed, label }: MatchRowProps) => (
  <li
    className={`grid grid-cols-[minmax(0,1fr)_--spacing(18)_minmax(0,1fr)_--spacing(16)] items-center gap-3 border-t border-line px-3.5 py-2.5 first:border-t-0 ${isFollowed ? 'bg-accent-bg font-semibold' : 'font-medium'}`}
  >
    <span className="flex min-w-0 items-center justify-end gap-2">
      <span className="truncate">{match.home.name}</span>
      <Crest team={match.home} className="size-6.5 text-[10px]" />
    </span>
    <span className="rounded-md bg-bg py-0.5 text-center font-mono text-sm font-medium">
      {middleOf(match)}
    </span>
    <span className="flex min-w-0 items-center gap-2">
      <Crest team={match.away} className="size-6.5 text-[10px]" />
      <span className="truncate">{match.away.name}</span>
    </span>
    <span className="text-right text-xs font-normal text-muted">{label}</span>
  </li>
);

interface MatchListProps {
  readonly group: MatchGroup;
  readonly team: number;
  /** On the right of each match, instead of its minute or day. */
  readonly labelOf?: (match: Fixture) => string;
}

export const MatchList = ({ group: { title, matches }, team, labelOf }: MatchListProps) => (
  <section aria-label={title} className="flex flex-col gap-2">
    <h2 className="text-[13px] font-semibold">
      {title} {title === 'Live' && <span className="font-medium text-muted">{matches.length}</span>}
    </h2>
    <Card className="overflow-hidden p-0">
      <ul>
        {matches.map((match) => (
          <MatchRow
            key={match.id}
            match={match}
            isFollowed={isTeamIn(match, team)}
            label={labelOf?.(match) ?? <StateLabel match={match} />}
          />
        ))}
      </ul>
    </Card>
  </section>
);
