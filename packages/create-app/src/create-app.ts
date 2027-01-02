import { join } from 'node:path';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { copyApp, replaceIn } from './copy-app.ts';

const TEMPLATE = join(import.meta.dirname, '../../../templates/starter');

interface NewAppOptions {
  /** The name people see. Without one, it comes from the app's name. */
  readonly displayName?: string;
  /** The starter template's folder. */
  readonly template?: string;
}

/** Such as "Rain check" for `rain-check`. */
const displayNameFor = (name: string): string => {
  const words = name.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const checkName = (name: string): void => {
  const result = manifestSchema.shape.name.safeParse(name);
  if (result.success) return;
  const [issue] = result.error.issues;
  throw new Error(`The name "${name}" ${issue?.message ?? "can't be used"}.`);
};

const fillIn = async (folder: string, name: string, displayName: string): Promise<void> => {
  const names = { '"starter"': JSON.stringify(name), '"Starter"': JSON.stringify(displayName) };
  await replaceIn(join(folder, 'app.json'), names);
  await replaceIn(join(folder, 'package.json'), names);
  await replaceIn(join(folder, 'README.md'), { '# Starter': `# ${displayName}` });
};

/** Copies the starter template into the apps folder, with the app's name. Returns its folder. */
export const createApp = async (
  name: string,
  appsDirectory: string,
  { displayName = displayNameFor(name), template = TEMPLATE }: NewAppOptions = {},
): Promise<string> => {
  checkName(name);
  return copyApp(template, {
    name,
    appsDirectory,
    finish: (folder) => fillIn(folder, name, displayName),
  });
};
