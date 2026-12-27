import { useStorage } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  readonly greeting: string;
  readonly name: string;
  readonly isCountShown: boolean;
}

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
        setProblem(error instanceof Error ? error : new Error(String(error)));
      }
    };
    void load();
  }, [getAppConfig]);

  // Such as when the user turns off this app's storage permission. Offtab shows the message.
  if (problem) throw problem;

  const changeSettings = async (changes: Partial<Settings>) => {
    if (!settings) return;
    const changed = { ...settings, ...changes };
    setSettings(changed);
    await setAppConfig({ ...changed });
  };
  return { settings, changeSettings };
};
