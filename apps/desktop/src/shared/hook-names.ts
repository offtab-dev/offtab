export const HOOK_NAMES = [
  'onInstall',
  'onUpdate',
  'onEnable',
  'onDisable',
  'onUninstall',
] as const;

export type HookName = (typeof HOOK_NAMES)[number];
