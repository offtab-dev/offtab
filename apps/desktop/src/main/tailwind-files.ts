import sdkTailwind from '@offtab/app-sdk/tailwind.css?raw';
import sdkTheme from '@offtab/app-sdk/tailwind-theme.css?raw';
import tailwind from 'tailwindcss/index.css?raw';
import preflight from 'tailwindcss/preflight.css?raw';
import theme from 'tailwindcss/theme.css?raw';
import utilities from 'tailwindcss/utilities.css?raw';

/** Offtab's copies, by the names that apps import, so apps don't have to install them. */
const STYLESHEETS: ReadonlyMap<string, string> = new Map([
  ['tailwindcss', tailwind],
  ['tailwindcss/index', tailwind],
  ['tailwindcss/preflight', preflight],
  ['tailwindcss/theme', theme],
  ['tailwindcss/utilities', utilities],
  ['@offtab/app-sdk/tailwind', sdkTailwind],
  ['@offtab/app-sdk/tailwind-theme', sdkTheme],
]);

/** Where Offtab's copy of a package's stylesheets would be. Only used to tell them apart. */
const SDK_FOLDER = '@offtab/app-sdk';

/** The stylesheet that `@import` means, if Offtab has it. `base` is where the `@import` is. */
export const findBundledStylesheet = (id: string, base: string) => {
  const name = base === SDK_FOLDER ? id.replace(/^\.\//, `${SDK_FOLDER}/`) : id;
  const content = STYLESHEETS.get(name.replace(/\.css$/, ''));
  if (content === undefined) return undefined;
  const isSdk = name.startsWith(SDK_FOLDER);
  return { path: name, base: isSdk ? SDK_FOLDER : 'tailwindcss', content };
};

/** The code of the SDK's components, for isolated apps, which need their classes. */
const SDK_COMPONENTS = import.meta.glob<string>(
  '../../../../packages/app-sdk/src/components/*.tsx',
  { query: '?raw', import: 'default', eager: true },
);

export const sdkComponentCode = (): string => Object.values(SDK_COMPONENTS).join('\n');
