import { parse } from 'yaml';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';

/** A package from the registry only has a hash. One from Git, a URL or a folder says where it is. */
const fromRegistry = z.strictObject({ resolution: z.strictObject({ integrity: z.string() }) });
const lockfileSchema = z.object({
  packages: z.record(z.string(), z.object({ resolution: z.unknown() })).optional(),
});

/**
 * Every package in a `pnpm-lock.yaml`, however deep, such as `zod@4.6.7`. Refuses any that aren't
 * from the registry.
 */
export const packagesInLockfile = (text: string): readonly string[] => {
  const { packages = {} } = lockfileSchema.parse(parse(text));
  return Object.entries(packages).map(([id, { resolution }]) => {
    if (fromRegistry.safeParse({ resolution }).success) return id;
    throw new OfftabError(
      'PACKAGE_NOT_FROM_REGISTRY',
      `${id} doesn't come from the npm registry, so Offtab didn't download it.`,
    );
  });
};
