import { parse } from 'yaml';
import { z } from 'zod';
import { OfftabError } from '../shared/errors';

const refuse = (id: string): never => {
  throw new OfftabError(
    'PACKAGE_NOT_FROM_REGISTRY',
    `${id} doesn't come from the npm registry, so Offtab didn't download it.`,
  );
};

/** A package from the registry only has a hash. One from Git, a URL or a folder says where it is. */
const fromRegistry = z.strictObject({ resolution: z.strictObject({ integrity: z.string() }) });
const pnpmSchema = z.object({
  packages: z.record(z.string(), z.object({ resolution: z.unknown() })).optional(),
});

/**
 * Every package in a `pnpm-lock.yaml`, however deep, such as `zod@4.6.7`. Refuses any that aren't
 * from the registry.
 */
export const packagesInPnpmLockfile = (text: string): readonly string[] => {
  const { packages = {} } = pnpmSchema.parse(parse(text));
  return Object.entries(packages).map(([id, { resolution }]) =>
    fromRegistry.safeParse({ resolution }).success ? id : refuse(id),
  );
};

const npmPackageSchema = z.object({
  version: z.string().optional(),
  /** Where it comes from. Missing for one that's inside another package. */
  resolved: z.string().optional(),
  link: z.boolean().optional(),
});
const npmSchema = z.object({ packages: z.record(z.string(), npmPackageSchema) });
const INSTALLED = 'node_modules/';
const STARTS_WITH_DIGIT = /^\d/;

const isFromNpm = (item: z.infer<typeof npmPackageSchema>, npmUrl: string): boolean => {
  if (item.link) return false;
  if (item.resolved !== undefined) return item.resolved.startsWith(`${npmUrl}/`);
  return STARTS_WITH_DIGIT.test(item.version ?? '');
};

/**
 * Every package in a `package-lock.json`, however deep, such as `node_modules/zod`. Refuses any that
 * aren't from the registry.
 */
export const packagesInNpmLockfile = (text: string, npmUrl: string): readonly string[] => {
  const { packages } = npmSchema.parse(JSON.parse(text));
  // The others are the app itself, and folders that npm doesn't install.
  const installed = Object.entries(packages).filter(([path]) => path.includes(INSTALLED));
  return installed.map(([path, item]) =>
    isFromNpm(item, npmUrl)
      ? path
      : refuse(path.slice(path.lastIndexOf(INSTALLED) + INSTALLED.length)),
  );
};
