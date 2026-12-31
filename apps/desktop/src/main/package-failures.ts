import { OfftabError } from '../shared/errors';
import { MIN_AGE_DAYS } from './package-tool';

interface Failure {
  readonly pattern: RegExp;
  readonly code: string;
  readonly explain: (match: RegExpExecArray) => string;
}

const DAYS = String(MIN_AGE_DAYS);

const FAILURES: readonly Failure[] = [
  {
    pattern: /Version (\S+) .*of (\S+) does not meet the minimumReleaseAge/,
    code: 'PACKAGE_TOO_NEW',
    explain: ([, version = '', name = '']) =>
      `${name} ${version} is less than ${DAYS} days old, so Offtab didn't download it.`,
  },
  {
    // The package is there, but every version is too new.
    pattern: /No matching version found for (\S+)@latest/,
    code: 'PACKAGE_TOO_NEW',
    explain: ([, name = '']) =>
      `${name} has no version that's at least ${DAYS} days old, so Offtab didn't download it.`,
  },
  {
    // npm says the same for a version that doesn't exist.
    pattern: /No matching version found for (\S+) with a date before/,
    code: 'PACKAGE_TOO_NEW',
    explain: ([, name = '']) =>
      `${name} isn't on the npm registry, or is less than ${DAYS} days old. Offtab didn't download it.`,
  },
  {
    // npm, when every version is too new.
    pattern: /No versions available for (\S+)/,
    code: 'PACKAGE_TOO_NEW',
    explain: ([, name = '']) =>
      `${name} has no version that's at least ${DAYS} days old, so Offtab didn't download it.`,
  },
  {
    pattern: /ERR_PNPM_EXOTIC_SUBDEP\s+Exotic dependency "([^"]+)"/,
    code: 'PACKAGE_NOT_FROM_REGISTRY',
    explain: ([, name = '']) =>
      `${name} doesn't come from the npm registry, so Offtab didn't install it.`,
  },
  {
    pattern: /ERR_PNPM_(?:FETCH_404|NO_MATCHING_VERSION)|code E404/,
    code: 'PACKAGE_NOT_FOUND',
    explain: () => "A package or version isn't on the npm registry.",
  },
];

/** Turns npm's or pnpm's output into a message for the user. */
export const explainFailure = (appName: string, output: string): OfftabError => {
  for (const { pattern, code, explain } of FAILURES) {
    const match = pattern.exec(output);
    if (match) return new OfftabError(code, explain(match));
  }
  return new OfftabError(
    'NPM_PACKAGES_FAILED',
    `The packages couldn't be installed. See ~/.offtab/logs/apps/${appName}.log.`,
  );
};
