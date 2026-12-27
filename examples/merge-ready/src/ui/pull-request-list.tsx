import { Badge, Card } from '@offtab/app-sdk';
import type { PullRequest } from './merge-ready-api.ts';

type State = PullRequest['state'];

/** In the order they're listed. */
const STATES: readonly { state: State; label: string; colour: string }[] = [
  { state: 'ready', label: 'Ready to merge', colour: 'text-ok' },
  { state: 'waitingForReviews', label: 'Waiting for reviews', colour: 'text-muted' },
  { state: 'checksRunning', label: 'Checks running', colour: 'text-muted' },
  { state: 'checksFailing', label: 'Checks failing', colour: 'text-danger' },
  { state: 'changesRequested', label: 'Changes requested', colour: 'text-warn' },
  { state: 'conflicts', label: 'Conflicts', colour: 'text-danger' },
  { state: 'blocked', label: 'Blocked', colour: 'text-warn' },
  { state: 'unknown', label: 'GitHub is checking', colour: 'text-muted' },
  { state: 'draft', label: 'Draft', colour: 'text-muted' },
];

const orderOf = ({ state }: PullRequest): number =>
  STATES.findIndex((each) => each.state === state);

const StateLabel = ({ state }: { readonly state: State }) => {
  const { label, colour } = STATES.find((each) => each.state === state) ?? {};
  if (state === 'ready') return <Badge tone="accent">{label}</Badge>;
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-xs font-medium ${colour ?? ''}`}>
      <span className="size-1.75 rounded-full bg-current" />
      {label}
    </span>
  );
};

const describe = ({ repository, number, approvals }: PullRequest): string => {
  const name = `${repository} #${String(number)}`;
  if (approvals === 0) return name;
  return `${name} · ${String(approvals)} ${approvals === 1 ? 'approval' : 'approvals'}`;
};

/** Opens on GitHub. */
const PullRequestRow = ({ pullRequest }: { readonly pullRequest: PullRequest }) => (
  <li className="border-t border-line first:border-t-0">
    <a
      href={pullRequest.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-hover"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{pullRequest.title}</span>
        <span className="block truncate text-xs text-muted">{describe(pullRequest)}</span>
      </span>
      <StateLabel state={pullRequest.state} />
    </a>
  </li>
);

/** By state, ready ones first. */
export const PullRequestList = ({
  pullRequests,
}: {
  readonly pullRequests: readonly PullRequest[];
}) => (
  <Card className="overflow-hidden p-0!">
    <ul>
      {pullRequests
        .toSorted((first, second) => orderOf(first) - orderOf(second))
        .map((pullRequest) => (
          <PullRequestRow key={pullRequest.id} pullRequest={pullRequest} />
        ))}
    </ul>
  </Card>
);
