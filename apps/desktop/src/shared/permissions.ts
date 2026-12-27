/** The permissions Offtab knows, as in `app.json`. */
export const PERMISSION_NAMES = [
  'notifications',
  'storage',
  'secrets',
  'backend',
  'network',
] as const;

export type PermissionName = (typeof PERMISSION_NAMES)[number];
