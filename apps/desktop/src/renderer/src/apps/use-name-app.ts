import { useState } from 'react';
import type { IpcResponse } from '../../../shared/ipc-contract';
import { messageOf } from '../ipc-error';
import { useAppsStore } from './apps-store';
import { describeNewApp } from './describe-new-app';

export interface MadeApp extends IpcResponse<'apps.create'> {
  readonly displayName: string;
}

/** The name the user is typing for a new app, and making that app. */
export const useNameApp = (directory: string, onMade: (app: MadeApp) => void) => {
  const { apps = [], refresh } = useAppsStore();
  const [typed, setTyped] = useState('');
  const [failure, setFailure] = useState<string>();
  const [isMaking, setIsMaking] = useState(false);
  const { location, problem = failure } = describeNewApp(typed, directory, apps);

  const type = (value: string): void => {
    setTyped(value);
    setFailure(undefined);
  };

  const make = async (): Promise<void> => {
    setIsMaking(true);
    try {
      const displayName = typed.trim();
      const app = await window.offtab.invoke('apps.create', { displayName });
      await refresh();
      onMade({ ...app, displayName });
    } catch (error) {
      setFailure(messageOf(error));
      setIsMaking(false);
    }
  };

  return { typed, type, location, problem, canMake: location !== undefined && !isMaking, make };
};
