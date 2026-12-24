import { chmod, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { expandHome, loadAppsDirectory, shortenHome } from './apps-directory';

let home: string;
let configFile: string;

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'offtab-apps-directory-'));
  configFile = join(home, 'config.json');
});

afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});

const load = () => loadAppsDirectory({ configFile, home });

describe('loadAppsDirectory', () => {
  it('suggests a folder until one is chosen', async () => {
    const directory = await load();
    expect(await directory.getStatus()).toEqual({
      state: 'unset',
      path: join(home, 'offtab-apps'),
    });
  });

  it('creates the chosen folder and remembers it', async () => {
    await (await load()).choose('~/offtab-apps');
    expect(await (await load()).getStatus()).toEqual({
      state: 'ready',
      path: join(home, 'offtab-apps'),
    });
  });

  it('uses an existing folder as it is', async () => {
    const folder = join(home, 'mine');
    await mkdir(join(folder, 'some-app'), { recursive: true });
    await (await load()).choose(folder);
    expect(await readdir(folder)).toEqual(['some-app']);
  });

  it('notices when the folder has gone', async () => {
    const directory = await load();
    await directory.choose('~/offtab-apps');
    await rm(join(home, 'offtab-apps'), { recursive: true });
    expect(await directory.getStatus()).toMatchObject({ state: 'missing' });
  });

  it('keeps other settings in the config file', async () => {
    await writeFile(configFile, JSON.stringify({ other: 1 }));
    await (await load()).choose('~/offtab-apps');
    expect(JSON.parse(await readFile(configFile, 'utf8'))).toMatchObject({ other: 1 });
  });

  it.each(['', 'offtab-apps', './apps'])('refuses the relative path "%s"', async (path) => {
    await expect((await load()).choose(path)).rejects.toMatchObject({
      code: 'APPS_DIRECTORY_NOT_ABSOLUTE',
    });
  });

  it('refuses a file, and saves nothing', async () => {
    const file = join(home, 'notes.txt');
    await writeFile(file, '');
    const directory = await load();
    await expect(directory.choose(file)).rejects.toMatchObject({
      code: 'APPS_DIRECTORY_NOT_A_FOLDER',
    });
    expect(await directory.getStatus()).toMatchObject({ state: 'unset' });
  });

  // Windows has no such mode, and root can write anywhere.
  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'refuses a folder it can’t write to',
    async () => {
      const folder = join(home, 'locked');
      await mkdir(folder);
      await chmod(folder, 0o500);
      const directory = await load();
      await expect(directory.choose(folder)).rejects.toMatchObject({
        code: 'APPS_DIRECTORY_NOT_WRITABLE',
      });
      await expect(directory.choose(join(folder, 'new'))).rejects.toMatchObject({
        code: 'APPS_DIRECTORY_NOT_CREATED',
      });
    },
  );
});

describe('home folder paths', () => {
  it('expands ~ only as a whole first part', () => {
    expect(expandHome('~/apps', home)).toBe(join(home, 'apps'));
    expect(expandHome('~', home)).toBe(join(home));
    expect(expandHome('~other/apps', home)).toBe('~other/apps');
  });

  it('shortens only paths inside the home folder', () => {
    expect(shortenHome(join(home, 'apps'), home)).toBe(join('~', 'apps'));
    expect(shortenHome(`${home}-other`, home)).toBe(`${home}-other`);
  });
});
