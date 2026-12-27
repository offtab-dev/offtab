import { MATCH_COLUMNS } from './match-columns.ts';
import type { Fixture } from './matchday-api.ts';
import { listAssists, listScorers } from './sort-matches.ts';

interface PlayersProps {
  readonly label: string;
  readonly home: string;
  readonly away: string;
}

const Players = ({ label, home, away }: PlayersProps) => (
  <div className={`${MATCH_COLUMNS} items-baseline`}>
    <span className="text-right">{home}</span>
    <span className="text-center text-muted">{label}</span>
    <span>{away}</span>
  </div>
);

const hasScore = ({ home, away }: Fixture): boolean => home.score !== 0 || away.score !== 0;

/** Who scored, and who made the goals. */
export const MatchDetails = ({ match }: { readonly match: Fixture }) => {
  if (match.goals.length === 0) {
    return (
      <p className={`${MATCH_COLUMNS} pt-2.5 pb-4 text-xs font-normal text-muted`}>
        <span className="col-start-2 flex justify-center whitespace-nowrap">
          {hasScore(match) ? "The scorers aren't in yet" : 'No goals'}
        </span>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1.5 pt-2.5 pb-4 text-xs font-normal">
      <Players label="Goals" home={listScorers(match, 'home')} away={listScorers(match, 'away')} />
      <Players
        label={match.assists.length > 0 ? 'Assists' : 'No assists'}
        home={listAssists(match, 'home')}
        away={listAssists(match, 'away')}
      />
    </div>
  );
};
