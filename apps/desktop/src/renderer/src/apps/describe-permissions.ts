const DESCRIPTIONS: Readonly<Record<string, string>> = {
  notifications: 'Send you notifications',
  storage: 'Save data on this computer',
  secrets: 'Store secrets, such as access tokens',
  schedules: 'Run jobs on a schedule, even when its page is closed',
  backend: 'Run a program in the background',
};

/** An app's permissions in plain words. A permission Offtab doesn't know is shown by name. */
export const describePermissions = (
  permissions: Readonly<Record<string, unknown>>,
): readonly string[] =>
  Object.entries(permissions).flatMap(([key, value]) => {
    if (key === 'network' && Array.isArray(value)) {
      return value.map((host) => `Connect to ${String(host)}`);
    }
    if (value === false) return [];
    return [DESCRIPTIONS[key] ?? `Other: ${key}`];
  });
