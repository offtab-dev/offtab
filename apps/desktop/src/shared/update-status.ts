import { z } from 'zod';

export const updateStatusSchema = z.discriminatedUnion('state', [
  /** This Offtab can't update itself, such as in `pnpm dev`. */
  z.object({ state: z.literal('off') }),
  /** There was nothing newer at `checkedAt`. `null` until the first check. */
  z.object({ state: z.literal('idle'), checkedAt: z.number().nullable() }),
  z.object({ state: z.literal('checking') }),
  z.object({ state: z.literal('downloading'), version: z.string() }),
  /** Downloaded, and installs when the user restarts. */
  z.object({ state: z.literal('ready'), version: z.string() }),
  /** Offtab can't install it here, so the user has to download it. */
  z.object({ state: z.literal('available'), version: z.string() }),
  z.object({ state: z.literal('installing'), version: z.string() }),
  /** The last check or download failed. */
  z.object({ state: z.literal('failed') }),
]);

export type UpdateStatus = z.output<typeof updateStatusSchema>;
