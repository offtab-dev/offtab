/**
 * What a pull request is waiting for:
 *
 * - `ready`: nothing. It has its approvals, and can be merged.
 * - `waitingForReviews`, `changesRequested`, `conflicts` and `draft`.
 * - `checksFailing` and `checksRunning`.
 * - `blocked`: something else, such as a branch that's out of date.
 * - `unknown`: GitHub is still working it out.
 *
 * @typedef {'ready' | 'waitingForReviews' | 'changesRequested' | 'checksFailing' | 'checksRunning'
 *   | 'conflicts' | 'draft' | 'blocked' | 'unknown'} PullRequestState
 *
 * @typedef {object} PullRequest
 * @property {string} id
 * @property {string} url
 * @property {string} repository Its name, without the owner.
 * @property {number} number
 * @property {string} title
 * @property {number} approvals
 * @property {PullRequestState} state
 */

const MERGEABLE = ['CLEAN', 'HAS_HOOKS'];
const CHECKS_FAILED = ['FAILURE', 'ERROR'];
const CHECKS_RUNNING = ['PENDING', 'EXPECTED'];

const countReviews = ({ latestOpinionatedReviews }, wanted) =>
  latestOpinionatedReviews.nodes.filter(({ state }) => state === wanted).length;

/** `reviewDecision` is `null` when the repository doesn't require reviews. One approval will do. */
const readReviews = (pullRequest) => {
  const { reviewDecision } = pullRequest;
  if (reviewDecision !== null) return reviewDecision;
  if (countReviews(pullRequest, 'CHANGES_REQUESTED') > 0) return 'CHANGES_REQUESTED';
  return countReviews(pullRequest, 'APPROVED') > 0 ? 'APPROVED' : 'REVIEW_REQUIRED';
};

/** For one that has its approvals. `checks` is `undefined` if the token can't read them. */
const findMergeState = (mergeStateStatus, checks) => {
  if (MERGEABLE.includes(mergeStateStatus)) return 'ready';
  if (mergeStateStatus === 'UNKNOWN') return 'unknown';
  return CHECKS_RUNNING.includes(checks) ? 'checksRunning' : 'blocked';
};

/** @returns {PullRequestState} */
const findState = (pullRequest) => {
  const { isDraft, mergeStateStatus } = pullRequest;
  const checks = pullRequest.statusCheckRollup?.state;
  const haveChecksFailed = CHECKS_FAILED.includes(checks) && !MERGEABLE.includes(mergeStateStatus);
  const reviews = readReviews(pullRequest);

  if (isDraft) return 'draft';
  if (mergeStateStatus === 'DIRTY') return 'conflicts';
  if (reviews === 'CHANGES_REQUESTED') return 'changesRequested';
  if (haveChecksFailed) return 'checksFailing';
  if (reviews === 'REVIEW_REQUIRED') return 'waitingForReviews';
  return findMergeState(mergeStateStatus, checks);
};

/** @returns {PullRequest} */
export const readPullRequest = (pullRequest) => ({
  id: pullRequest.id,
  url: pullRequest.url,
  repository: pullRequest.repository.name,
  number: pullRequest.number,
  title: pullRequest.title,
  approvals: countReviews(pullRequest, 'APPROVED'),
  state: findState(pullRequest),
});
