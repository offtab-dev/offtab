import { Button, EmptyState, PageHeader, useNavigate } from '@offtab/app-sdk';
import { describeProblems, findCheckedAt, formatAge } from './describe-news.ts';
import type { FeedState, Results } from './sports-news-api.ts';
import { StoryList } from './story-list.tsx';
import { Styles } from './styles.tsx';
import { useResults } from './use-results.ts';

const Notice = ({ text }: { readonly text: string }) => (
  <p role="status" className="rounded-lg bg-panel px-4 py-3">
    {text}
  </p>
);

/** ESPN's terms ask for this beside the stories. */
const Credit = ({ feeds }: { readonly feeds: readonly FeedState[] }) => {
  const checkedAt = findCheckedAt(feeds);
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted">
      <span>{checkedAt !== undefined && `Checked ${formatAge(checkedAt, Date.now())}`}</span>
      <a
        href="https://www.espn.com/"
        target="_blank"
        rel="noreferrer"
        className="font-medium text-accent-text"
      >
        Stories from ESPN
      </a>
    </div>
  );
};

interface StoriesProps {
  readonly results: Results;
  readonly onOpenSettings: () => void;
}

const Stories = ({ results, onOpenSettings }: StoriesProps) => {
  const { words, feeds, stories } = results;
  if (feeds.length === 0) {
    const button = (
      <Button variant="primary" onClick={onOpenSettings}>
        Open Settings
      </Button>
    );
    return (
      <EmptyState title="Which sports do you follow?" actions={button}>
        Choose one to see its news.
      </EmptyState>
    );
  }
  const hasAnswer = feeds.some(({ fetchedAt }) => fetchedAt !== null);
  const isEmpty = stories.length === 0;
  const hint = words.length === 0 ? undefined : 'New ones appear when they mention your words.';
  return (
    <section aria-label="Stories" className="flex flex-col gap-3">
      {describeProblems(feeds, Date.now()).map((text) => (
        <Notice key={text} text={text} />
      ))}
      {!isEmpty && <StoryList stories={stories} />}
      {hasAnswer && isEmpty && <EmptyState title="No stories yet">{hint}</EmptyState>}
      {hasAnswer && <Credit feeds={feeds} />}
    </section>
  );
};

const SportsNewsPage = () => {
  const { results, problem } = useResults();
  const navigate = useNavigate();
  const openSettings = (): void => {
    navigate('/settings');
  };
  return (
    <div className="flex max-w-240 flex-col gap-5 px-7 pt-2 pb-7">
      <Styles />
      <PageHeader title="Sports News" actions={<Button onClick={openSettings}>Settings</Button>} />
      {problem !== undefined && <Notice text={problem} />}
      {results && <Stories results={results} onOpenSettings={openSettings} />}
    </div>
  );
};

export default SportsNewsPage;
