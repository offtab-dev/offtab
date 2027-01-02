import { useStorage } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import type { Town } from './find-towns.ts';

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  /** Left out until the user chooses one. */
  readonly place?: Town;
  readonly hasAlerts: boolean;
  readonly hoursBefore: number;
}

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/** `settings` is `undefined` until Offtab has read them. */
export const useSettings = () => {
  const { getAppConfig, setAppConfig } = useStorage();
  const [settings, setSettings] = useState<Settings>();
  const [problem, setProblem] = useState<Error>();

  useEffect(() => {
    const load = async () => {
      try {
        setSettings((await getAppConfig()) as unknown as Settings);
      } catch (error) {
        setProblem(toError(error));
      }
    };
    void load();
  }, [getAppConfig]);

  // Such as when the user turns off this app's storage permission. Offtab shows the message.
  if (problem) throw problem;

  const saveSettings = async (changed: Settings) => {
    setSettings(changed);
    try {
      await setAppConfig({ ...changed });
    } catch (error) {
      setProblem(toError(error));
    }
  };
  return { settings, saveSettings };
};
