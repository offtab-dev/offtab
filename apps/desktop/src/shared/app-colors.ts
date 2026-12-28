import { APP_COLOR_NAMES } from '@offtab/manifest/app-color-names';
import type { AppColorName } from '@offtab/manifest/app-color-names';

interface AppColor {
  readonly background: string;
  readonly icon: string;
}

const LIGHT_ICON = '#ffffff';
const DARK_ICON = '#15171a';
const HASH_FACTOR = 31;

/** The same in both themes. */
export const APP_COLORS: Readonly<Record<AppColorName, AppColor>> = {
  green: { background: '#08824a', icon: LIGHT_ICON },
  teal: { background: '#0b7f88', icon: LIGHT_ICON },
  sky: { background: '#3cb4ee', icon: DARK_ICON },
  blue: { background: '#2f6be6', icon: LIGHT_ICON },
  purple: { background: '#7a4fd6', icon: LIGHT_ICON },
  pink: { background: '#cc2f76', icon: LIGHT_ICON },
  red: { background: '#d8362e', icon: LIGHT_ICON },
  brown: { background: '#96603a', icon: LIGHT_ICON },
  yellow: { background: '#ffc928', icon: DARK_ICON },
  lime: { background: '#a3d12f', icon: DARK_ICON },
};

/** For an app that doesn't choose a colour. The same name always gets the same one. */
export const pickAppColor = (appName: string): AppColorName => {
  let hash = 0;
  for (const character of appName) {
    hash = (Math.imul(hash, HASH_FACTOR) + character.charCodeAt(0)) >>> 0;
  }
  return APP_COLOR_NAMES[hash % APP_COLOR_NAMES.length] ?? 'green';
};
