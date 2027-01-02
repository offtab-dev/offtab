/** `name` is for the middle of a sentence. `path` is part of the feed's address, which ESPN chose. */
export const SPORTS = [
  { id: 'football', label: 'Football', name: 'football', path: 'soccer' },
  { id: 'nfl', label: 'NFL', name: 'NFL', path: 'nfl' },
  { id: 'nba', label: 'NBA', name: 'NBA', path: 'nba' },
  { id: 'motorsports', label: 'Motorsports', name: 'motorsports', path: 'rpm' },
] as const;

export type Sport = (typeof SPORTS)[number]['id'];

export const labelOf = (sport: Sport): string => SPORTS.find(({ id }) => id === sport)?.label ?? '';
