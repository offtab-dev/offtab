const ask = async (path, method) => {
  const response = await fetch(`offtab://apps/focus-timer/api/timer${path}`, { method });
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.message);
  return answer;
};

export const getTimer = () => ask('', 'GET');

/** `action` is `start`, `pause`, `reset`, `skip`, or a session to go to. Gives the changed timer. */
export const changeTimer = (action) => ask(`/${action}`, 'POST');
