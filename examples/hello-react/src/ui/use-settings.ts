import { useStorage } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  readonly greeting: string;
  readonly name: string;
  readonly isCountShown: boolean;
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

  const changeSettings = async (changes: Partial<Settings>) => {
    if (!settings) return;
    const changed = { ...settings, ...changes };
    setSettings(changed);
    try {
      await setAppConfig({ ...changed });
    } catch (error) {
      setProblem(toError(error));
    }
  };
  return { settings, changeSettings };
};
