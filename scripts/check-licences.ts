// Fails if a production dependency has a licence that isn't MIT-compatible.
import { execFileSync } from 'node:child_process';

const ALLOWED = new Set([
  'MIT',
  'ISC',
  '0BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'CC0-1.0',
  // The SIL Open Font License, for the bundled fonts.
  'OFL-1.1',
]);

/** Installed, but not in what we publish. */
const NOT_PUBLISHED = new Set([
  // Only js-yaml's command-line tool uses it.
  'argparse',
  // Next.js only uses it to build the site.
  'caniuse-lite',
]);

interface LicencedPackage {
  readonly name: string;
  readonly versions: readonly string[];
}

const report = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], { encoding: 'utf8' });
const byLicence = JSON.parse(report) as Record<string, readonly LicencedPackage[]>;

const problems = Object.entries(byLicence)
  .filter(([licence]) => !ALLOWED.has(licence))
  .flatMap(([licence, packages]) =>
    packages
      .filter(({ name }) => !NOT_PUBLISHED.has(name))
      .map(({ name, versions }) => `${name}@${versions.join(', ')}: ${licence}`),
  );

const count = Object.values(byLicence).flat().length;
if (problems.length > 0) {
  process.stderr.write(`Licences that aren't MIT-compatible:\n${problems.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`All ${String(count)} production dependencies have allowed licences.\n`);
