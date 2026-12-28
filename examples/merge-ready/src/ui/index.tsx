import { Button, EmptyState, PageHeader, useNavigate } from '@offtab/app-sdk';
import type { Results } from './merge-ready-api.ts';
import { PullRequestList } from './pull-request-list.tsx';
import { Styles } from './styles.tsx';
import { useResults } from './use-results.ts';

const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

const describe = ({ login, checkedAt }: Results): string | undefined => {
  if (login === null || checkedAt === null) return undefined;
  return `Signed in as ${login} · checked ${TIME.format(checkedAt)}`;
};

interface NoTokenProps {
  readonly onOpenSettings: () => void;
}

const NoToken = ({ onOpenSettings }: NoTokenProps) => (
  <EmptyState
    title="Add your GitHub token"
    actions={
      <Button variant="primary" onClick={onOpenSettings}>
        Open Settings
      </Button>
    }
  >
    Merge Ready needs it to see your pull requests.
  </EmptyState>
);

interface PullRequestsProps extends NoTokenProps {
  readonly results: Results;
}

const PullRequests = ({ results, onOpenSettings }: PullRequestsProps) => {
  const { hasToken, checkedAt, pullRequests } = results;
  if (!hasToken) return <NoToken onOpenSettings={onOpenSettings} />;
  if (checkedAt === null) return null;
  if (pullRequests.length === 0) return <EmptyState title="No open pull requests" />;
  const readyCount = pullRequests.filter(({ state }) => state === 'ready').length;
  return (
    <section aria-label="Your pull requests" className="flex flex-col gap-2">
      <p className="text-xs text-muted">
        {pullRequests.length} open · {readyCount} ready to merge
      </p>
      <PullRequestList pullRequests={pullRequests} />
    </section>
  );
};

const MergeReadyPage = () => {
  const { results, problem, isChecking, check } = useResults();
  const navigate = useNavigate();
  const openSettings = (): void => {
    navigate('/settings');
  };
  const actions = (
    <>
      {results?.hasToken && (
        <Button disabled={isChecking} onClick={() => void check()}>
          Check now
        </Button>
      )}
      <Button onClick={openSettings}>Settings</Button>
    </>
  );
  return (
    <div className="flex max-w-240 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader title="Merge Ready" actions={actions}>
        {results && describe(results)}
      </PageHeader>
      {problem !== undefined && (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      )}
      {results && <PullRequests results={results} onOpenSettings={openSettings} />}
    </div>
  );
};

export default MergeReadyPage;
