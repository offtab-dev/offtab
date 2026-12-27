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

  useEffect(() => {
    const load = async () => {
      setSettings((await getAppConfig()) as unknown as Settings);
    };
    void load();
  }, [getAppConfig]);

  const changeSettings = async (changes: Partial<Settings>) => {
    if (!settings) return;
    const changed = { ...settings, ...changes };
    setSettings(changed);
    await setAppConfig({ ...changed });
  };
  return { settings, changeSettings };
};
