/** The colours an app can have. There's no orange, because orange means unread. */
export const APP_COLOR_NAMES = [
  'green',
  'teal',
  'sky',
  'blue',
  'purple',
  'pink',
  'red',
  'brown',
  'yellow',
  'lime',
] as const;

export type AppColorName = (typeof APP_COLOR_NAMES)[number];
