const TIME = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const DAY = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

/** The time for today's notifications, and the date for older ones. */
export const formatSentTime = (createdAt: number, now: Date): string => {
  const sent = new Date(createdAt);
  return (sent.toDateString() === now.toDateString() ? TIME : DAY).format(sent);
};
