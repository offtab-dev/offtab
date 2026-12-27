import { SettingsSelect } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import { getTeams } from './matchday-api.ts';
import type { Team } from './matchday-api.ts';

const LABEL = 'Team';

/** The teams, or why they can't be loaded. */
const useTeams = () => {
  const [teams, setTeams] = useState<readonly Team[]>();
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let isOpen = true;
    const load = async () => {
      try {
        const loaded = await getTeams();
        if (isOpen) setTeams(loaded);
      } catch (error) {
        if (isOpen) setProblem(error instanceof Error ? error.message : String(error));
      }
    };
    void load();
    return () => {
      isOpen = false;
    };
  }, []);
  return { teams, problem };
};

interface TeamSelectProps {
  readonly team: number;
  readonly onChange: (team: number) => void;
}

export const TeamSelect = ({ team, onChange }: TeamSelectProps) => {
  const { teams, problem } = useTeams();
  const value = String(team);
  const change = (chosen: string): void => {
    onChange(Number(chosen));
  };

  if (!teams) {
    const label = problem === undefined ? 'Loading…' : 'Not available';
    return (
      <SettingsSelect
        label={LABEL}
        description={problem}
        value={value}
        options={[{ value, label }]}
        disabled
        onChange={change}
      />
    );
  }

  const options = teams.map(({ id, name }) => ({ value: String(id), label: name }));
  // The demo only has two teams, and a team can leave the league.
  const isListed = teams.some(({ id }) => id === team);
  if (!isListed) options.unshift({ value, label: 'Choose a team' });
  return <SettingsSelect label={LABEL} value={value} options={options} onChange={change} />;
};
