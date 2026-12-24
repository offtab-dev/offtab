import { useState } from 'react';
import { useNavigate } from 'react-router';
import { messageOf } from '../ipc-error';

/** The state and actions of the apps directory form. Saving opens Manage apps. */
export const useAppsDirectoryForm = (initialPath: string) => {
  const navigate = useNavigate();
  const [path, setPath] = useState(initialPath);
  const [problem, setProblem] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  const changePath = (newPath: string): void => {
    setPath(newPath);
    setProblem(undefined);
  };

  const browse = async (): Promise<void> => {
    const chosen = await window.offtab.invoke('appsDirectory.browse');
    if (chosen.path !== null) changePath(chosen.path);
  };

  const save = async (): Promise<void> => {
    setIsSaving(true);
    setProblem(undefined);
    try {
      await window.offtab.invoke('appsDirectory.choose', { path });
      await navigate('/apps', { replace: true });
    } catch (error) {
      setProblem(messageOf(error));
      setIsSaving(false);
    }
  };

  return { path, problem, isSaving, changePath, browse, save };
};
