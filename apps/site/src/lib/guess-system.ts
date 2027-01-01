export type System = 'linux' | 'mac' | 'windows' | 'other';

/** Which system a browser is on, from its user agent. Phones are `other`: Offtab isn't for them. */
export const guessSystem = (userAgent: string): System => {
  // Android's says Linux, and an iPhone's says Mac.
  if (/Android|iPhone|iPad/.test(userAgent)) return 'other';
  if (userAgent.includes('Windows')) return 'windows';
  if (userAgent.includes('Mac')) return 'mac';
  if (userAgent.includes('Linux')) return 'linux';
  return 'other';
};
