const LOCALE = 'en-GB';
const TIME = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });
const DAY = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT_MONTH = new Intl.DateTimeFormat(LOCALE, { month: 'short' });
const WEEKDAYS = ['Sun', 'Mon', 'Tues', 'Wed', 'Thurs', 'Fri', 'Sat'];
const ORDINALS = new Intl.PluralRules(LOCALE, { type: 'ordinal' });
const ORDINAL_ENDINGS = { one: 'st', two: 'nd', few: 'rd', other: 'th', zero: 'th', many: 'th' };
const SHORT_DAY = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric' });

/** Such as `15:00`, in the computer's own time zone. */
export const formatTime = (date: string | Date): string => TIME.format(new Date(date));

/** Such as `Saturday 2 January`. A match can have no date yet. */
export const formatDay = (date: string | null): string =>
  date === null ? 'Date to be confirmed' : DAY.format(new Date(date)).replace(',', '');

/** Such as `Sat 2`. */
export const formatShortDay = (date: string): string => SHORT_DAY.format(new Date(date));

/** Such as `Tues 29th Dec - 20:15`. */
export const formatKickOff = (kickOff: string | null): string => {
  if (kickOff === null) return 'Date to be confirmed';
  const date = new Date(kickOff);
  const day = date.getDate();
  const ending = ORDINAL_ENDINGS[ORDINALS.select(day)];
  const weekday = WEEKDAYS[date.getDay()] ?? '';
  return `${weekday} ${String(day)}${ending} ${SHORT_MONTH.format(date)} - ${formatTime(date)}`;
};
