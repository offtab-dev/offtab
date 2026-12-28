import { APP_COLOR_NAMES } from '@offtab/manifest/app-color-names';
import type { AppColorName } from '@offtab/manifest/app-color-names';

interface AppColor {
  readonly background: string;
  readonly icon: string;
  /** How much of it goes in coloured text, so that it's readable in both themes. */
  readonly textStrength: string;
}

const DARKER = { icon: '#ffffff', textStrength: '60%' };
const BRIGHTER = { icon: '#15171a', textStrength: '40%' };
const HASH_FACTOR = 31;

/** The same in both themes. */
export const APP_COLORS: Readonly<Record<AppColorName, AppColor>> = {
  green: { background: '#08824a', ...DARKER },
  teal: { background: '#0b7f88', ...DARKER },
  sky: { background: '#3cb4ee', ...BRIGHTER },
  blue: { background: '#2f6be6', ...DARKER },
  purple: { background: '#7a4fd6', ...DARKER },
  pink: { background: '#cc2f76', ...DARKER },
  red: { background: '#d8362e', ...DARKER },
  brown: { background: '#96603a', ...DARKER },
  yellow: { background: '#ffc928', ...BRIGHTER },
  lime: { background: '#a3d12f', ...BRIGHTER },
};

/** For an app that doesn't choose a colour. The same name always gets the same one. */
export const pickAppColor = (appName: string): AppColorName => {
  let hash = 0;
  for (const character of appName) {
    hash = (Math.imul(hash, HASH_FACTOR) + character.charCodeAt(0)) >>> 0;
  }
  return APP_COLOR_NAMES[hash % APP_COLOR_NAMES.length] ?? 'green';
};
