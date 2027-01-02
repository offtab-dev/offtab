import type { Sport } from './sports.ts';

/** These match `configSchema` in `app.json`, which has the defaults. */
export interface Settings {
  readonly words: readonly string[];
  readonly sports: readonly Sport[];
  readonly hasAlerts: boolean;
}
