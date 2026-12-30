// Fails unless a tag, such as v0.1.0, matches the version of everything it releases.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RELEASED = ['apps/desktop', 'packages/app-sdk', 'packages/client-node'];

const versionOf = (folder: string): string => {
  const file = join(import.meta.dirname, '..', folder, 'package.json');
  const { version } = JSON.parse(readFileSync(file, 'utf8')) as { readonly version: string };
  return version;
};

const [, , tag = ''] = process.argv;
const problems = RELEASED.map((folder) => ({ folder, version: versionOf(folder) }))
  .filter(({ version }) => tag !== `v${version}`)
  .map(({ folder, version }) => `${folder} has version ${version}`);

if (problems.length > 0) {
  process.stderr.write(`The tag "${tag}" doesn't match:\n${problems.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`Everything has the version in ${tag}.\n`);
