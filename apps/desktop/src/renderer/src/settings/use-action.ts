import { useState } from 'react';
import { messageOf } from '../ipc-error';

/** Runs an action, and keeps the message to show if it fails. */
export const useAction = () => {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const run = async (action: () => Promise<void>): Promise<void> => {
    setIsBusy(true);
    setProblem(undefined);
    try {
      await action();
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setIsBusy(false);
    }
  };

  return { isBusy, problem, run };
};
