const runAfter = async <T>(previous: unknown, task: () => Promise<T>): Promise<T> => {
  await Promise.allSettled([previous]);
  return task();
};

/** Runs one task at a time for each app. Two at once could lose a change. */
export const createTurns = () => {
  const last = new Map<string, Promise<unknown>>();
  return <T>(appName: string, task: () => Promise<T>): Promise<T> => {
    const result = runAfter(last.get(appName), task);
    last.set(appName, result);
    return result;
  };
};
