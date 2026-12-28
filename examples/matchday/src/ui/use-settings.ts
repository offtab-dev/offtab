import { useStorage } from '@offtab/app-sdk';
import { useEffect, useState } from 'react';
import { ApiError, checkNow } from './matchday-api.ts';
import type { Status } from './matchday-api.ts';

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  readonly source: Status['source'];
  /** The team's id. */
  readonly team: number;
  readonly startingSoon: boolean;
  readonly minutesBefore: number;
  readonly kickOff: boolean;
  readonly goals: boolean;
  readonly fullTime: boolean;
}

/** Uses the new settings for alerts straight away. */
const tellBackend = async (): Promise<void> => {
  try {
    await checkNow();
  } catch (error) {
    // Not running, so it reads them when it starts.
    if (!(error instanceof ApiError)) throw error;
  }
};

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
      return;
    }
    await tellBackend();
  };
  return { settings, changeSettings };
};
