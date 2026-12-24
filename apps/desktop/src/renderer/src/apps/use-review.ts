import { useEffect, useState } from 'react';
import type { AppApproval } from '../../../shared/app-approval';
import { codeOf, messageOf } from '../ipc-error';
import { useAppsStore } from './apps-store';

const CHANGED_MESSAGE = 'This app just changed. Check it again.';

const getReview = (name: string) => window.offtab.invoke('apps.getReview', { name });

/** Loads what the user has to agree to, and enables the app once they do. */
export const useReview = (name: string, onDone: () => void) => {
  const refresh = useAppsStore((state) => state.refresh);
  const [review, setReview] = useState<AppApproval>();
  const [problem, setProblem] = useState<string>();
  const [isEnabling, setIsEnabling] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      try {
        const loaded = await getReview(name);
        if (isCurrent) setReview(loaded);
      } catch (error) {
        if (isCurrent) setProblem(messageOf(error));
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [name]);

  const showFailure = async (error: unknown): Promise<void> => {
    const hasChanged = codeOf(error) === 'APP_NEEDS_REVIEW';
    setProblem(hasChanged ? CHANGED_MESSAGE : messageOf(error));
    if (hasChanged) setReview(await getReview(name));
  };

  const approve = async (approval: AppApproval): Promise<void> => {
    setIsEnabling(true);
    setProblem(undefined);
    try {
      await window.offtab.invoke('apps.enable', { name, approval });
      await refresh();
      onDone();
    } catch (error) {
      setIsEnabling(false);
      await showFailure(error);
    }
  };

  return { review, problem, isEnabling, approve };
};
