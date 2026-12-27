import { OfftabError } from '../shared/errors';
import type { AppCatalogue } from './app-catalogue';

/** A whole number, or a word or two such as "Live". */
export type BadgeValue = number | string;

/** What fits beside an app's name. */
const MAX_TEXT_LENGTH = 8;

export interface Badges {
  /** By app name. Apps without a badge aren't in it. */
  readonly getAll: () => ReadonlyMap<string, BadgeValue>;
  /** Shows it beside an app that's on. 0 or less, or empty text, removes it. */
  readonly set: (appName: string, badge: BadgeValue) => void;
  readonly clear: (appName: string) => void;
}

/** What can be shown, or `undefined` if there's nothing to show. */
const toShown = (badge: BadgeValue): BadgeValue | undefined => {
  if (typeof badge === 'string')
    return badge.trim().slice(0, MAX_TEXT_LENGTH).trimEnd() || undefined;
  const whole = Math.floor(badge);
  return whole > 0 ? whole : undefined;
};

/** What apps show beside their names in the sidebar. They last until the app is turned off or Offtab quits. */
export const createBadges = (catalogue: Pick<AppCatalogue, 'list'>): Badges => {
  const badges = new Map<string, BadgeValue>();
  return {
    getAll: () => badges,
    set: (appName, badge) => {
      const isOn = catalogue.list().some(({ name, isEnabled }) => name === appName && isEnabled);
      if (!isOn) throw new OfftabError('APP_UNAVAILABLE', "That app isn't on.");
      const shown = toShown(badge);
      if (shown === undefined) badges.delete(appName);
      else badges.set(appName, shown);
    },
    clear: (appName) => {
      badges.delete(appName);
    },
  };
};
