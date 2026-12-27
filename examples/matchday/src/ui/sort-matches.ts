import type { Fixture } from './matchday-api.ts';

export const isTeamIn = ({ home, away }: Fixture, team: number): boolean =>
  home.id === team || away.id === team;

const withStatus = (fixtures: readonly Fixture[], status: Fixture['status']) =>
  fixtures.filter((fixture) => fixture.status === status);

/** The match a team is playing, or else its next one, or else its last. `fixtures` are by kick-off. */
export const findMainMatch = (fixtures: readonly Fixture[], team: number): Fixture | undefined => {
  const own = fixtures.filter((fixture) => isTeamIn(fixture, team));
  return (
    withStatus(own, 'live')[0] ??
    withStatus(own, 'scheduled')[0] ??
    withStatus(own, 'finished').at(-1)
  );
};

export interface MatchGroup {
  readonly title: string;
  readonly matches: readonly Fixture[];
}

/** One gameweek's matches: live ones first, then results, then the rest. Leaves out empty groups. */
export const groupByStatus = (
  fixtures: readonly Fixture[],
  gameweek: number,
): readonly MatchGroup[] => {
  const current = fixtures.filter((fixture) => fixture.gameweek === gameweek);
  return [
    { title: 'Live', matches: withStatus(current, 'live') },
    { title: 'Full time', matches: withStatus(current, 'finished') },
    { title: 'Still to play', matches: withStatus(current, 'scheduled') },
  ].filter(({ matches }) => matches.length > 0);
};

/** The matches to come, by day. */
export const groupByDay = (
  fixtures: readonly Fixture[],
  nameDay: (kickOff: string | null) => string,
): readonly MatchGroup[] => {
  const days = Map.groupBy(withStatus(fixtures, 'scheduled'), ({ kickOff }) => nameDay(kickOff));
  return [...days].map(([title, matches]) => ({ title, matches }));
};

/** Such as `Barry (2) · Gruev (own goal)`. Leaves out goals whose scorer isn't known. */
export const listScorers = ({ goals }: Fixture, side: 'home' | 'away'): string => {
  const names = goals.flatMap((goal) => {
    if (goal.side !== side || goal.scorer === null) return [];
    return goal.isOwnGoal ? [`${goal.scorer} (own goal)`] : [goal.scorer];
  });
  const counts = Map.groupBy(names, (name) => name);
  return [...counts]
    .map(([name, { length }]) => (length > 1 ? `${name} (${String(length)})` : name))
    .join(' · ');
};
