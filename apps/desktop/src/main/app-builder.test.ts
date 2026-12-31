import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { createApp } from '@offtab/create-app/create-app';
import { manifestSchema } from '@offtab/manifest/manifest-schema';
import * as esbuild from 'esbuild';
import { createElement } from 'react';
import type { FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppBuilder } from './app-builder';
import type { AppBuilder } from './app-builder';
import type { UsableApp } from './app-catalogue';
import type { Esbuild } from './esbuild-program';

const DESKTOP = join(import.meta.dirname, '../..');
const WORKSHOP = join(DESKTOP, 'e2e/apps/workshop');
const MARKER = '.built-by-offtab';

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
let home: string;
let folder: string;
let log: string[];
let builder: AppBuilder;

const createBuilder = (version = '1.0.0', program: Esbuild = esbuild): AppBuilder =>
  createAppBuilder({
    loadEsbuild: () => Promise.resolve(program),
    openLog: () => ({
      getFile: () => 0,
      write: vi.fn(),
      note: (_label, text) => log.push(text),
      close: vi.fn(),
    }),
    version,
    logger,
  });

beforeEach(async () => {
  vi.clearAllMocks();
  home = await mkdtemp(join(tmpdir(), 'offtab-builder-'));
  folder = join(home, 'workshop');
  await cp(WORKSHOP, folder, { recursive: true });
  await cp(join(WORKSHOP, 'packages'), join(folder, 'node_modules'), { recursive: true });
  log = [];
  builder = createBuilder();
});

afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});

const read = (path: string): Promise<string> => readFile(join(folder, path), 'utf8');

const write = async (path: string, text: string): Promise<void> => {
  await mkdir(dirname(join(folder, path)), { recursive: true });
  await writeFile(join(folder, path), text);
};

const appIn = async (path: string): Promise<UsableApp> => {
  const text = await readFile(join(path, 'app.json'), 'utf8');
  return { folder: 'app', path, manifest: manifestSchema.parse(JSON.parse(text)) };
};

const build = async (): Promise<void> => builder.build(await appIn(folder));

describe('a build', () => {
  beforeEach(build);

  it('makes pages that share a package with React in it', async () => {
    // Offtab's page has these. Here, Node finds them.
    await symlink(
      join(DESKTOP, 'node_modules/react'),
      join(folder, 'node_modules/react'),
      'junction',
    );
    const page = (await import(pathToFileURL(join(folder, 'ui/index.js')).href)) as {
      default: FunctionComponent;
    };
    const html = renderToStaticMarkup(createElement(page.default));
    expect(html).toContain('Clicks: 7');
    expect(html).toContain('src="data:image/svg+xml');

    const settings = (await import(pathToFileURL(join(folder, 'ui/settings.js')).href)) as {
      mount: (element: object) => void;
    };
    const element = { textContent: '' };
    settings.mount(element);
    expect(element.textContent).toBe('Workshop settings');
  });

  it("puts Tailwind's classes and a package's CSS in one stylesheet", async () => {
    const css = await read('ui/index.css');
    expect(css).toContain('padding: 13px');
    expect(css).toContain('--tw-content: "x"');
    expect(css).toContain('.old-clicks');
    const files = await readdir(join(folder, 'ui'));
    const images = [...css.matchAll(/url\("?\.\/([^")]+)"?\)/g)].map(([, name]) => name);
    expect(images).toHaveLength(2);
    expect(files).toEqual(expect.arrayContaining(images));
  });

  it('copies public files, and leaves nothing else behind', async () => {
    expect(await read('ui/fonts/note.txt')).toBe('Copied as it is.\n');
    expect(await readdir(folder)).not.toContain('.offtab-build');
    expect(log).toEqual(['done']);
  });

  it('makes a backend that runs, with an older package in it', async () => {
    await rm(join(folder, 'node_modules'), { recursive: true });
    const file = join(folder, 'backend/index.js');
    const { stdout } = await promisify(execFile)(process.execPath, [file]);
    expect(stdout).toBe(`Runs on ${process.platform}`);
  });

  it('makes a backend that leaves out a compiled package, and nothing else', async () => {
    const app = await appIn(folder);
    const backend = { ...app.manifest.backend, entryPoint: 'backend/uses-compiled.js' };
    await builder.build({
      ...app,
      manifest: manifestSchema.parse({ ...app.manifest, backend }),
    });
    await rm(join(folder, 'node_modules/old-clicks'), { recursive: true });
    const file = join(folder, 'backend/uses-compiled.js');
    const { stdout } = await promisify(execFile)(process.execPath, [file]);
    expect(stdout).toBe(`Hello from a compiled package on ${process.platform}`);
  });

  it('keeps the last working files when the next one fails', async () => {
    const before = await read('ui/index.js');
    await write('src/ui/title.ts', "export const TITLE = 'New';\nexport const = 1;\n");
    await write('src/backend/index.js', "import 'not-installed';\n");
    await expect(build()).rejects.toMatchObject({
      code: 'APP_BUILD_FAILED',
      message: expect.stringMatching(
        /^Offtab couldn't build this app\. src\/.+, line \d: /,
      ) as string,
    });
    expect(await read('ui/index.js')).toBe(before);
    expect(await readdir(folder)).not.toContain('.offtab-build');
  });

  it('says where a mistake is, and removes files that are no longer made', async () => {
    await write('src/ui/title.ts', "export const TITLE = 'New';\nexport const = 1;\n");
    await expect(build()).rejects.toThrow('src/ui/title.ts, line 2: Expected identifier');
    expect(log.at(-1)).toContain('src/ui/title.ts, line 2');

    await write('src/ui/title.ts', "export const TITLE = 'New';\n");
    await rm(join(folder, 'public'), { recursive: true });
    await build();
    expect(await readdir(join(folder, 'ui'))).not.toContain('fonts');
  });
});

describe('what a build may read', () => {
  beforeEach(async () => {
    await writeFile(join(home, 'secret.js'), "export default 'secret';\n");
    await writeFile(join(home, 'secret.css'), '.secret {}\n');
    await writeFile(join(home, 'secret.svg'), '<svg />');
  });

  const refuses = async (): Promise<void> => {
    await expect(build()).rejects.toThrow("outside the app's folder");
    expect(await readdir(folder)).not.toContain('ui');
  };

  it.each([
    ['src/ui/title.ts', "export { default as TITLE } from '../../../secret.js';"],
    ['src/ui/more.css', "@import '../../../secret.css';"],
    ['src/ui/more.css', ".a { background: url('../../../secret.svg'); }"],
    ['src/ui/more.css', "@source '../../../secret.js';"],
    ['src/backend/index.js', "import '../../../secret.js';"],
  ])('refuses %s with %s', async (path, text) => {
    await write(path, text);
    await refuses();
  });

  // Windows only lets administrators link to files.
  it.skipIf(process.platform === 'win32').each(['src/ui/dot.svg', 'public/link.svg'])(
    'refuses a link out of the folder at %s',
    async (path) => {
      await rm(join(folder, path), { force: true });
      await symlink(join(home, 'secret.svg'), join(folder, path));
      await refuses();
    },
  );

  it.each(['@plugin "./plugin.js";', '@config "./tailwind.config.js";'])(
    "doesn't run the code in %s",
    async (line) => {
      await write('src/ui/more.css', line);
      await write('src/ui/plugin.js', "throw new Error('It ran.');");
      await write('src/ui/tailwind.config.js', "throw new Error('It ran.');");
      await expect(build()).rejects.toThrow("Offtab doesn't run Tailwind plugins");
    },
  );
});

describe('which apps it builds', () => {
  it('leaves an app with its own build script alone', async () => {
    await write('package.json', JSON.stringify({ scripts: { build: 'make' } }));
    await write('src/ui/title.ts', 'not code');
    await build();
    expect(await readdir(folder)).not.toContain('ui');
    expect(log).toEqual([]);
  });

  it('leaves an app without a src folder alone', async () => {
    await rm(join(folder, 'src'), { recursive: true });
    await write('ui/index.js', 'by hand');
    await build();
    expect(await read('ui/index.js')).toBe('by hand');
  });

  it('never replaces files that it did not build', async () => {
    await write('ui/index.js', 'by hand');
    await expect(build()).rejects.toThrow("has files that Offtab didn't build");
    expect(await read('ui/index.js')).toBe('by hand');
  });

  it('says which source is missing', async () => {
    await rm(join(folder, 'src/ui/settings.ts'));
    await expect(build()).rejects.toThrow('app.json names ui/settings.js');
  });

  it('builds the starter template with nothing installed', async () => {
    const starter = await createApp('rain-check', home);
    await builder.build(await appIn(starter));
    expect(await readdir(starter)).not.toContain('node_modules');
    const built = ['index.css', 'index.js'];
    expect(await readdir(join(starter, 'ui'))).toEqual(expect.arrayContaining(built));
    expect(await readdir(join(starter, 'backend'))).toContain('index.js');
    expect(await readFile(join(starter, 'ui/index.css'), 'utf8')).toContain('.px-7');
  });

  it('builds the example in the guide for AI tools', async () => {
    const starter = await createApp('rain-check', home);
    const guide = await readFile(join(starter, 'AGENTS.md'), 'utf8');
    const files = [...guide.matchAll(/^```\w+ title="([^"]+)"\n(.*?)^```/gms)];
    for (const [, path = '', code = ''] of files) await writeFile(join(starter, path), code);
    await builder.build(await appIn(starter));
    const built = ['index.css', 'index.js', 'settings.js'];
    expect(await readdir(join(starter, 'ui'))).toEqual(expect.arrayContaining(built));
  });
});

it("gives an isolated app the classes of Offtab's components", async () => {
  const lines = [
    "@import 'tailwindcss';",
    "@import '@offtab/app-sdk/tailwind-theme.css';",
    "@source '../../node_modules/@offtab/app-sdk';",
  ];
  await write('src/ui/index.css', lines.join('\n'));
  await build();
  expect(await read('ui/index.css')).toContain('.bg-control');
});

it('only builds again when the source or Offtab has changed', async () => {
  const app = await appIn(folder);
  const buildChanged = (from = builder) => from.buildChanged([app]);
  await buildChanged();
  await buildChanged();
  expect(log).toEqual(['done']);

  await write('src/ui/title.ts', "export const TITLE = 'Changed';\n");
  await buildChanged();
  await buildChanged(createBuilder('2.0.0'));
  expect(log).toEqual(['done', 'done', 'done']);
  expect(await read(`backend/${MARKER}`)).toMatch(/^2\.0\.0 /);

  await write('src/ui/title.ts', 'not code');
  await buildChanged();
  expect(logger.warn).toHaveBeenCalledOnce();
});

// Windows can't delete or replace a file that is being read.
it('has stopped reading files when it says that a build failed', async () => {
  let running = 0;
  const slowBackend: Esbuild = {
    build: async (options) => {
      running += 1;
      if (options.platform === 'node') await sleep(100);
      try {
        return await esbuild.build(options);
      } finally {
        running -= 1;
      }
    },
  };
  await write('src/ui/title.ts', 'not code');
  const failing = createBuilder('1.0.0', slowBackend).build(await appIn(folder));
  await expect(failing).rejects.toMatchObject({ code: 'APP_BUILD_FAILED' });
  expect(running).toBe(0);
});
