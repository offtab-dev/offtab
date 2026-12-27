import { useEffect, useState } from 'react';

/** What `load` gives, or `undefined` until then. `load` must stay the same between renders. */
export const useLoaded = <T>(load: () => Promise<T>) => {
  const [value, setValue] = useState<T>();
  const [problem, setProblem] = useState<Error>();

  useEffect(() => {
    const start = async () => {
      try {
        setValue(await load());
      } catch (error) {
        setProblem(error instanceof Error ? error : new Error(String(error)));
      }
    };
    void start();
  }, [load]);

  // Such as when the user turns off this app's storage permission. Offtab shows the message.
  if (problem) throw problem;
  return [value, setValue] as const;
};
