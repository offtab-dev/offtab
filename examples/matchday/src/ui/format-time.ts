const LOCALE = 'en-GB';
const TIME = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });
const DAY = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT_DAY = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric' });

/** Such as `15:00`, in the computer's own time zone. */
export const formatTime = (date: string | Date): string => TIME.format(new Date(date));

/** Such as `Saturday 2 January`. A match can have no date yet. */
export const formatDay = (date: string | null): string =>
  date === null ? 'Date to be confirmed' : DAY.format(new Date(date)).replace(',', '');

/** Such as `Sat 2`. */
export const formatShortDay = (date: string): string => SHORT_DAY.format(new Date(date));
