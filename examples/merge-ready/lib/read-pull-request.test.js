import { expect, it } from 'vitest';
import { readPullRequest } from './read-pull-request.js';

const review = (state) => ({ state });
const approved = review('APPROVED');
const changesRequested = review('CHANGES_REQUESTED');

const stateOf = ({ checks = 'SUCCESS', reviews = [], ...changes }) =>
  readPullRequest({
    id: 'PR_1',
    url: 'https://github.com/dev-sam/shop-api/pull/1',
    number: 1,
    title: 'Fix checkout',
    isDraft: false,
    mergeStateStatus: 'CLEAN',
    reviewDecision: 'APPROVED',
    repository: { name: 'shop-api' },
    latestOpinionatedReviews: { nodes: reviews },
    statusCheckRollup: checks === null ? null : { state: checks },
    ...changes,
  }).state;

it.each([
  ['approved, with checks passed', {}, 'ready'],
  ['approved, with no checks', { checks: null }, 'ready'],
  ['a draft', { isDraft: true }, 'draft'],
  ['conflicts', { mergeStateStatus: 'DIRTY' }, 'conflicts'],
  ['not enough approvals', { reviewDecision: 'REVIEW_REQUIRED' }, 'waitingForReviews'],
  ['changes requested', { reviewDecision: 'CHANGES_REQUESTED' }, 'changesRequested'],
  ['failed checks', { mergeStateStatus: 'UNSTABLE', checks: 'FAILURE' }, 'checksFailing'],
  ['failed required checks', { mergeStateStatus: 'BLOCKED', checks: 'ERROR' }, 'checksFailing'],
  ['running checks', { mergeStateStatus: 'UNSTABLE', checks: 'PENDING' }, 'checksRunning'],
  ['checks the token cannot read', { mergeStateStatus: 'UNSTABLE', checks: null }, 'blocked'],
  ['an old branch', { mergeStateStatus: 'BEHIND' }, 'blocked'],
  ['a state GitHub is working out', { mergeStateStatus: 'UNKNOWN' }, 'unknown'],
])('sorts a pull request with %s', (_name, changes, state) => {
  expect(stateOf(changes)).toBe(state);
});

it.each([
  ['no reviews', [], 'waitingForReviews'],
  ['an approval', [approved], 'ready'],
  ['an approval, and changes requested', [approved, changesRequested], 'changesRequested'],
])("sorts one with %s, when the repository doesn't need reviews", (_name, reviews, state) => {
  expect(stateOf({ reviewDecision: null, reviews })).toBe(state);
});
