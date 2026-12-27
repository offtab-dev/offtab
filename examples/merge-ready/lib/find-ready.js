/**
 * Compares the pull requests with `saved`, which is what this gave as `ready` at the last check.
 * `newlyReady` are the ones to say something about. The first check for a person has none: what's
 * ready then isn't news.
 */
export const findReady = ({ login, pullRequests }, saved) => {
  const wasReady = saved?.login === login ? saved.ids : undefined;
  const isReady = ({ id, state }) => {
    // GitHub works it out again after each change to the main branch. Until then, it's as it was.
    if (state === 'unknown') return wasReady?.includes(id) ?? false;
    return state === 'ready';
  };
  const ready = pullRequests.filter(isReady);
  const newlyReady = wasReady ? ready.filter(({ id }) => !wasReady.includes(id)) : [];
  return { ready: { login, ids: ready.map(({ id }) => id) }, newlyReady };
};
