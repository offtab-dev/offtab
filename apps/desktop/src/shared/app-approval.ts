import { z } from 'zod';
import { HOOK_NAMES } from './hook-names';
import { PERMISSION_NAMES } from './permissions';

/** What a user agrees to when they review an app. */
export const appApprovalSchema = z.object({
  permissions: z.record(z.string(), z.unknown()),
  /** The exact shell commands, by hook. */
  hooks: z.partialRecord(z.enum(HOOK_NAMES), z.string()),
});

export type AppApproval = z.infer<typeof appApprovalSchema>;

/** The permissions the user has turned off since they agreed. */
export const revokedSchema = z.array(z.enum(PERMISSION_NAMES));

export const appGrantsSchema = appApprovalSchema.extend({ revoked: revokedSchema });

export type AppGrants = z.infer<typeof appGrantsSchema>;
