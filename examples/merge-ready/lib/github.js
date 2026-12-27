import { readFileSync } from 'node:fs';
import { readPullRequest } from './read-pull-request.js';

const API = 'https://api.github.com/graphql';
const QUERY = readFileSync(new URL('pull-requests.graphql', import.meta.url), 'utf8');
const TIMEOUT_MS = 15_000;
const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60_000;

const UNREADABLE = "Merge Ready can't read GitHub's answer.";

const UNAUTHORISED = 401;
const FORBIDDEN = 403;
const TOO_MANY_REQUESTS = 429;

const send = async (token) => {
  try {
    return await fetch(API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'merge-ready-example/1.0' },
      body: JSON.stringify({ query: QUERY }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error("Couldn't reach GitHub.", { cause: error });
  }
};

/** When GitHub will answer again. It says how long to wait, or when the hour's limit ends. */
const describeLimit = ({ headers }) => {
  const retryAfter = Number(headers.get('retry-after')) * MS_PER_SECOND;
  const untilReset = Number(headers.get('x-ratelimit-reset')) * MS_PER_SECOND - Date.now();
  const minutes = Math.max(Math.ceil((retryAfter || untilReset) / MS_PER_MINUTE), 1);
  const time = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  return `GitHub has had too many requests. Try again in ${time}.`;
};

/** GitHub uses both statuses for its limits, and 403 for other things too. */
const isLimited = ({ status, headers }) => {
  if (![FORBIDDEN, TOO_MANY_REQUESTS].includes(status)) return false;
  return headers.has('retry-after') || headers.get('x-ratelimit-remaining') === '0';
};

const checkStatus = (response) => {
  if (response.ok) return;
  if (response.status === UNAUTHORISED) {
    throw new Error("GitHub didn't accept the token. It may be wrong, or have expired.");
  }
  if (isLimited(response)) throw new Error(describeLimit(response));
  throw new Error(`GitHub answered with an error (${response.status}).`);
};

/** The token may not be allowed to read checks. The rest still works without them. */
const isAboutChecks = ({ type, path }) =>
  type === 'FORBIDDEN' && path?.includes('statusCheckRollup');

/** GraphQL also puts errors in an answer that looks fine. */
const checkErrors = (response, errors) => {
  const [error] = errors.filter((each) => !isAboutChecks(each));
  if (!error) return;
  if (error.type === 'RATE_LIMITED') throw new Error(describeLimit(response));
  if (error.type === 'FORBIDDEN') throw new Error("The token can't read pull requests.");
  throw new Error(`GitHub answered with an error: ${error.message}`);
};

const readAnswer = async (response) => {
  let answer;
  try {
    answer = await response.json();
  } catch (error) {
    throw new Error(UNREADABLE, { cause: error });
  }
  checkErrors(response, answer.errors ?? []);
  if (!answer.data) throw new Error(UNREADABLE);
  return answer.data;
};

/**
 * The user's open pull requests, up to 100, with the last changed first.
 *
 * @param {string} token
 * @returns {Promise<{ login: string, pullRequests: import('./read-pull-request.js').PullRequest[] }>}
 */
export const getPullRequests = async (token) => {
  const response = await send(token);
  checkStatus(response);
  const { viewer, search } = await readAnswer(response);
  return { login: viewer.login, pullRequests: search.nodes.map(readPullRequest) };
};
