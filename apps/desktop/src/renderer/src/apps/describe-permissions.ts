import { PERMISSION_NAMES } from '../../../shared/permissions';
import type { PermissionName } from '../../../shared/permissions';

export interface PermissionDescription {
  /** `null` for one that Offtab doesn't know. */
  readonly name: PermissionName | null;
  readonly label: string;
  readonly detail?: string;
}

const DESCRIPTIONS: Readonly<Record<PermissionName, Omit<PermissionDescription, 'name'>>> = {
  notifications: { label: 'Send you notifications' },
  storage: { label: 'Save data on this computer' },
  secrets: { label: 'Store secrets', detail: 'Such as access tokens.' },
  backend: {
    label: 'Run a program in the background',
    detail: 'It has full access to your files.',
  },
  network: { label: 'Connect to the internet' },
};

const isAskedFor = (value: unknown): boolean =>
  Array.isArray(value) ? value.length > 0 : value !== false;

/** What an app asks for, in plain words. A permission Offtab doesn't know is shown by its key. */
export const describePermissions = (
  permissions: Readonly<Record<string, unknown>>,
): readonly PermissionDescription[] =>
  Object.entries(permissions)
    .filter(([, value]) => isAskedFor(value))
    .map(([key, value]) => {
      const name = PERMISSION_NAMES.find((each) => each === key);
      if (name === undefined) return { name: null, label: `Other: ${key}` };
      const hosts = name === 'network' && Array.isArray(value) && { detail: value.join(', ') };
      return { name, ...DESCRIPTIONS[name], ...hosts };
    });

/** What to say about the list. */
export const permissionsNote = (
  permissions: readonly PermissionDescription[],
): string | undefined => {
  if (permissions.length === 0) return 'None.';
  const usesNetwork = permissions.some(({ name }) => name === 'network');
  return usesNetwork ? "Offtab doesn't block internet access yet." : undefined;
};
