/** `failing` means it stopped or didn't start, and Offtab is trying again. */
export const BACKEND_STATUSES = [
  'starting',
  'running',
  'failing',
  'stopping',
  /** Added since the app was last reviewed, so it can't run yet. */
  'needs-review',
] as const;

export type BackendStatus = (typeof BACKEND_STATUSES)[number];
