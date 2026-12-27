import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';

export interface Badges {
  /** Counts by app name. Apps without a badge aren't in it. */
  readonly getAll: () => ReadonlyMap<string, number>;
  /** Shows a whole number beside an app that's on. 0 or less removes it. */
  readonly set: (appName: string, count: number) => void;
  readonly clear: (appName: string) => void;
}

/** The numbers apps show in the sidebar. They last until the app is turned off or Offtab quits. */
export const createBadges = (catalogue: Pick<AppCatalogue, 'list'>): Badges => {
  const badges = new Map<string, number>();
  return {
    getAll: () => badges,
    set: (appName, count) => {
      const isOn = catalogue.list().some(({ name, isEnabled }) => name === appName && isEnabled);
      if (!isOn) throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
      const whole = Math.floor(count);
      if (whole > 0) badges.set(appName, whole);
      else badges.delete(appName);
    },
    clear: (appName) => {
      badges.delete(appName);
    },
  };
};
