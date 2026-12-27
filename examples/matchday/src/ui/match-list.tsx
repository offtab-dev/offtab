import { Card } from '@offtab/app-sdk';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { formatShortDay, formatTime } from './format-time.ts';
import { MATCH_COLUMNS } from './match-columns.ts';
import { MatchDetails } from './match-details.tsx';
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

const MatchCells = ({ match, label }: Omit<MatchRowProps, 'isFollowed'>) => (
  <>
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
  </>
);

const Chevron = ({ isOpen }: { readonly isOpen: boolean }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className={`size-3.5 fill-none stroke-current stroke-2 ${isOpen ? 'rotate-180' : ''}`}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const ROW = `${MATCH_COLUMNS} items-center py-2.5`;

/** A match that has started opens to show its goals. */
const StartedMatch = ({ match, label }: Omit<MatchRowProps, 'isFollowed'>) => {
  const [isOpen, setIsOpen] = useState(false);
  const labelWithChevron = (
    <span className="flex items-center justify-end gap-1.5">
      {label}
      <Chevron isOpen={isOpen} />
    </span>
  );
  return (
    <>
      <button
        type="button"
        aria-expanded={isOpen}
        className={`${ROW} w-full cursor-pointer text-left hover:bg-hover`}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        <MatchCells match={match} label={labelWithChevron} />
      </button>
      {isOpen && <MatchDetails match={match} />}
    </>
  );
};

const MatchRow = ({ match, isFollowed, label }: MatchRowProps) => (
  <li
    className={`border-t border-line first:border-t-0 ${isFollowed ? 'bg-accent-bg font-semibold' : 'font-medium'}`}
  >
    {match.status === 'scheduled' ? (
      <div className={ROW}>
        <MatchCells match={match} label={label} />
      </div>
    ) : (
      <StartedMatch match={match} label={label} />
    )}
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
