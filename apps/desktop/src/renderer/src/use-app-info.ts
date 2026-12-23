import { useEffect, useState } from 'react';
import type { IpcResponse } from '../../shared/ipc-contract';

type AppInfo = IpcResponse<'app.getInfo'>;

export const useAppInfo = (): AppInfo | undefined => {
  const [info, setInfo] = useState<AppInfo>();

  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      const result = await window.offtab.invoke('app.getInfo');
      if (isCurrent) setInfo(result);
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, []);

  return info;
};
