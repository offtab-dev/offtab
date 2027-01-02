import { useEffect, useState } from 'react';
import type { Example, ExampleName } from '../../../shared/examples';
import { messageOf } from '../ipc-error';
import { useAppsStore } from './apps-store';

/** The example apps, and copying them into the apps folder. */
export const useExamples = () => {
  const { apps = [], refresh } = useAppsStore();
  const [examples, setExamples] = useState<readonly Example[]>([]);
  const [problem, setProblem] = useState<string>();
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      try {
        const loaded = await window.offtab.invoke('examples.list');
        if (isCurrent) setExamples(loaded.examples);
      } catch (error) {
        if (isCurrent) setProblem(messageOf(error));
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, []);

  const isAdded = (name: ExampleName): boolean =>
    apps.some((app) => app.name === name && app.state !== 'missing');

  const add = async (name: ExampleName): Promise<void> => {
    if (isAdding || isAdded(name)) return;
    setIsAdding(true);
    setProblem(undefined);
    try {
      await window.offtab.invoke('examples.add', { name });
      await refresh();
    } catch (error) {
      setProblem(messageOf(error));
    }
    setIsAdding(false);
  };

  return { examples, problem, isAdded, add };
};
