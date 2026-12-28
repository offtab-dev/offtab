import { useStorage } from '@offtab/app-sdk';
import type { Colour } from './notes.ts';
import { useLoaded } from './use-loaded.ts';

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  /** For new notes. */
  readonly colour: Colour;
  readonly isTilted: boolean;
}

/** `settings` is `undefined` until Offtab has read them. */
export const useSettings = () => {
  const { getAppConfig, setAppConfig } = useStorage();
  const [config, setConfig, fail] = useLoaded(getAppConfig);
  const settings = config as Settings | undefined;

  const changeSettings = async (changes: Partial<Settings>) => {
    const changed = { ...config, ...changes };
    setConfig(changed);
    try {
      await setAppConfig(changed);
    } catch (error) {
      fail(error);
    }
  };
  return { settings, changeSettings };
};
