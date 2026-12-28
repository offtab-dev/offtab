import { Button, EmptyState, PageHeader, useNavigate } from '@offtab/app-sdk';
import { useState } from 'react';
import { FollowedMatch } from './followed-match.tsx';
import { formatDay, formatTime } from './format-time.ts';
import { MatchList } from './match-list.tsx';
import { findMainMatch, findNextMonth, groupByDay, groupByStatus } from './sort-matches.ts';
import { Styles } from './styles.tsx';
import { Tabs } from './tabs.tsx';
import { useMatchday } from './use-matchday.ts';
import type { Matchday } from './use-matchday.ts';

const SOURCES = { fpl: 'Fantasy Premier League', demo: 'Demo match' };
const TABS = ['Scores', 'Fixtures'] as const;

const Scores = ({ fixtures, gameweek, settings }: Matchday) => (
  <>
    <p className="text-xs text-muted">Gameweek {gameweek}</p>
    {groupByStatus(fixtures, gameweek).map((group) => (
      <MatchList key={group.title} group={group} team={settings.team} />
    ))}
  </>
);

const labelGameweek = ({ gameweek }: { readonly gameweek: number | null }): string =>
  gameweek === null ? '' : `GW ${String(gameweek)}`;

const Fixtures = ({ fixtures, settings, updatedAt }: Matchday) => {
  const days = groupByDay(findNextMonth(fixtures, updatedAt), formatDay);
  if (days.length === 0) return <EmptyState title="No matches in the next month" />;
  return days.map((group) => (
    <MatchList key={group.title} group={group} team={settings.team} labelOf={labelGameweek} />
  ));
};

const Matches = ({ matchday }: { readonly matchday: Matchday }) => {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Scores');
  const { fixtures, settings } = matchday;
  const mainMatch = findMainMatch(fixtures, settings.team);
  return (
    <>
      {mainMatch && <FollowedMatch match={mainMatch} settings={settings} />}
      <Tabs names={TABS} selected={tab} onSelect={setTab}>
        {tab === 'Scores' ? <Scores {...matchday} /> : <Fixtures {...matchday} />}
      </Tabs>
    </>
  );
};

const SettingsButton = () => {
  const navigate = useNavigate();
  const openSettings = (): void => {
    navigate('/settings');
  };
  return <Button onClick={openSettings}>Settings</Button>;
};

const MatchdayPage = () => {
  const { matchday, problem, refresh } = useMatchday();
  return (
    <div className="flex max-w-240 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader
        title="Matchday"
        actions={
          <>
            <Button onClick={() => void refresh()}>Refresh</Button>
            <SettingsButton />
          </>
        }
      >
        {matchday && `${SOURCES[matchday.source]} · updated ${formatTime(matchday.updatedAt)}`}
      </PageHeader>
      {problem !== undefined && (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      )}
      {matchday && <Matches matchday={matchday} />}
    </div>
  );
};

export default MatchdayPage;
