import { useCallback, useEffect, useState } from 'react';

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/** What `load` gives, or `undefined` until then. `load` must stay the same between renders.
 * `fail` shows an error in place of the page. */
export const useLoaded = <T>(load: () => Promise<T>) => {
  const [value, setValue] = useState<T>();
  const [problem, setProblem] = useState<Error>();
  const fail = useCallback((error: unknown) => {
    setProblem(toError(error));
  }, []);

  useEffect(() => {
    const start = async () => {
      try {
        setValue(await load());
      } catch (error) {
        fail(error);
      }
    };
    void start();
  }, [load, fail]);

  // Such as when the user turns off this app's storage permission. Offtab shows the message.
  if (problem) throw problem;
  return [value, setValue, fail] as const;
};
