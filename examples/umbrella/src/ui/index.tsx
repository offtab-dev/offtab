import { Button, EmptyState, PageHeader, useNavigate } from '@offtab/app-sdk';
import { Forecast, Notice } from './forecast.tsx';
import { Styles } from './styles.tsx';
import { useResults } from './use-results.ts';

interface NoTownProps {
  readonly onOpenSettings: () => void;
}

const NoTown = ({ onOpenSettings }: NoTownProps) => (
  <EmptyState
    title="Where are you?"
    actions={
      <Button variant="primary" onClick={onOpenSettings}>
        Choose a town
      </Button>
    }
  >
    Choose your town to see when it will rain.
  </EmptyState>
);

const UmbrellaPage = () => {
  const { results, problem } = useResults();
  const navigate = useNavigate();
  const openSettings = (): void => {
    navigate('/settings');
  };
  return (
    <div className="flex max-w-240 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader title="Umbrella" actions={<Button onClick={openSettings}>Settings</Button>} />
      {!results && problem !== undefined && <Notice problem={problem} />}
      {results?.place === null && <NoTown onOpenSettings={openSettings} />}
      {results?.place && <Forecast results={results} problem={problem} />}
    </div>
  );
};

export default UmbrellaPage;
