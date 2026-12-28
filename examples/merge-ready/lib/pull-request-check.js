import { findReady } from './find-ready.js';
import { getPullRequests } from './github.js';

const MS_PER_MINUTE = 60_000;
const TOKEN_KEY = 'github-token';
const SAVED_KEY = 'ready';

/**
 * What the page shows.
 *
 * @typedef {object} Results
 * @property {boolean} hasToken
 * @property {string | null} login
 * @property {import('./read-pull-request.js').PullRequest[]} pullRequests
 * @property {number | null} checkedAt When GitHub last answered, in milliseconds since 1970.
 * @property {string | null} problem Why the last check failed. The rest is from the one before.
 */

const NO_RESULTS = {
  hasToken: false,
  login: null,
  pullRequests: [],
  checkedAt: null,
  problem: null,
};

/** A failure only goes in the log, such as when the user has turned off notifications. */
const sendAlert = async (offtab, { repository, number, title, url }) => {
  try {
    await offtab.notify({
      title: `Ready to merge: ${repository} #${number}`,
      body: title,
      link: url,
    });
  } catch (error) {
    process.stderr.write(`Couldn't send an alert: ${error.message}\n`);
  }
};

/**
 * `check` asks GitHub, sends what's new, and gives the milliseconds to wait before the next one.
 * Without a token it asks nothing. `getResults` gives what the last check found.
 */
export const createPullRequestCheck = (offtab) => {
  /** @type {Results} */
  let results = NO_RESULTS;

  const update = async (token, { hasAlerts }) => {
    const answer = await getPullRequests(token);
    const { ready, newlyReady } = findReady(answer, await offtab.getData(SAVED_KEY));
    results = { ...results, ...answer, checkedAt: Date.now(), problem: null };

    // Saved before sending, so that nothing is sent twice if this stops halfway.
    await offtab.setData(SAVED_KEY, ready);
    await offtab.setBadge(ready.ids.length);
    if (!hasAlerts) return;
    for (const pullRequest of newlyReady) await sendAlert(offtab, pullRequest);
  };

  const check = async () => {
    try {
      const settings = await offtab.getAppConfig();
      const token = await offtab.getSecret(TOKEN_KEY);
      if (token === null) {
        results = NO_RESULTS;
        await offtab.setBadge(0);
      } else {
        results = { ...results, hasToken: true };
        await update(token, settings);
      }
      return settings.minutesBetweenChecks * MS_PER_MINUTE;
    } catch (error) {
      results = { ...results, problem: error.message };
      throw error;
    }
  };

  return { check, getResults: () => results };
};
