import { z } from 'zod';
import { HOOK_NAMES } from './hook-names';

/** What a user agrees to when they review an app. */
export const appApprovalSchema = z.object({
  permissions: z.record(z.string(), z.unknown()),
  /** The exact shell commands, by hook. */
  hooks: z.partialRecord(z.enum(HOOK_NAMES), z.string()),
});

export type AppApproval = z.infer<typeof appApprovalSchema>;
