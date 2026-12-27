import { isDeepStrictEqual } from 'node:util';
import type { Manifest } from '@offtab/manifest/manifest-schema';
import type { AppApproval } from '../shared/app-approval';
import { HOOK_NAMES } from '../shared/hook-names';
import type { HookName } from '../shared/hook-names';

/** Everything the user must agree to before the app runs. */
export const approvalFor = ({ permissions, backend, setup }: Manifest): AppApproval => {
  const hooks: AppApproval['hooks'] = {};
  for (const hook of HOOK_NAMES) {
    const command = setup?.[hook];
    if (command !== undefined) hooks[hook] = command;
  }
  // Asked for even if the app forgot to, because a backend can do anything a program can.
  return { permissions: backend ? { ...permissions, backend: true } : permissions, hooks };
};

const isPermissionCovered = (approved: unknown, asked: unknown): boolean => {
  if (asked === false) return true;
  if (!Array.isArray(asked)) return isDeepStrictEqual(approved, asked);
  // Such as the hosts in `network`.
  if (!Array.isArray(approved)) return asked.length === 0;
  return asked.every((item) => approved.some((each) => isDeepStrictEqual(each, item)));
};

/** Whether the user already agreed to everything an app asks for. It may ask for less. */
export const isCovered = (approved: AppApproval, asked: AppApproval): boolean => {
  for (const [key, value] of Object.entries(asked.permissions)) {
    if (!isPermissionCovered(approved.permissions[key], value)) return false;
  }
  for (const [hook, command] of Object.entries(asked.hooks)) {
    if (command !== approved.hooks[hook as HookName]) return false;
  }
  return true;
};
