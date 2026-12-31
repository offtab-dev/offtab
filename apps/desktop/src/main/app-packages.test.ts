import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NpmRegistry } from '../../e2e/npm-registry';
import { makeNpmTestApp, NODE_WITHOUT_NPM, publishCharts, TEST_NODE } from '../../e2e/npm-test-app';
import type { NpmTestApp } from '../../e2e/npm-test-app';

// npm and pnpm start several times in each test, which is slow on a CI runner.
vi.setConfig({ testTimeout: 60_000 });

const RAN = 'node_modules/zod/ran';
const INSTALL_SCRIPT = { postinstall: "node -e \"fs.writeFileSync('ran', '')\"" };
const OTHER_NODE = { ...TEST_NODE, version: '99.0.0' };

let test: NpmTestApp;
let registry: NpmRegistry;

beforeEach(async () => {
  test = await makeNpmTestApp();
  ({ registry } = test);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await test.close();
});

const inApp = (path: string): string => join(test.app.path, path);
const install = (): Promise<void> => test.installer.install(test.app);
const want = (dependencies: object): Promise<void> =>
  test.write('package.json', JSON.stringify({ name: 'hello', dependencies }));

describe.each([
  ['npm', TEST_NODE],
  ['pnpm', NODE_WITHOUT_NPM],
])('with %s', (tool, node) => {
  beforeEach(() => {
    test.situation.node = node;
  });

  it("installs packages, however deep, and leaves the app's own files alone", async () => {
    await publishCharts(registry);
    await want({ recharts: '^1.0.0' });
    const before = await test.read('package.json');
    expect(await test.installer.isOutdated(test.app)).toBe(true);

    await install();
    expect(await test.readLog()).toContain(`${tool}: install`);
    expect((await readdir(test.app.path)).sort()).toEqual(['node_modules', 'package.json']);
    expect(await test.read('package.json')).toBe(before);
    expect(existsSync(inApp('node_modules/@deep/est/index.js'))).toBe(true);
    expect(await test.installer.isOutdated(test.app)).toBe(false);
  });

  it('only runs install scripts for an app that may run programs', async () => {
    await registry.publish({ name: 'zod', scripts: INSTALL_SCRIPT });
    await want({ zod: '1.0.0' });
    await install();
    expect(existsSync(inApp(RAN))).toBe(false);

    test.situation.isAllowedToRun = true;
    await install();
    expect(existsSync(inApp(RAN))).toBe(true);
  });

  it('keeps the old packages if the new ones fail', async () => {
    await registry.publish({ name: 'zod' });
    await want({ zod: '1.0.0' });
    await install();
    await want({ zod: '1.0.0', missing: '1.0.0' });
    await expect(install()).rejects.toMatchObject({ code: 'PACKAGE_NOT_FOUND' });
    expect((await readdir(test.app.path)).sort()).toEqual(['node_modules', 'package.json']);
    expect(existsSync(inApp('node_modules/zod/index.js'))).toBe(true);
  });

  it('refuses a version that is too new, before any download', async () => {
    await publishCharts(registry, { daysOld: 1 });
    await want({ recharts: '1.0.0' });
    await expect(install()).rejects.toMatchObject({ code: 'PACKAGE_TOO_NEW' });
    expect(registry.downloads).toEqual([]);
  });

  it("refuses a package's file from somewhere else, however deep", async () => {
    await registry.publish({ name: 'other' });
    // Another name for the same server, so it looks like another registry.
    const url = `${registry.url.replace('127.0.0.1', 'localhost')}/other/-/other-1.0.0.tgz`;
    await publishCharts(registry, { dependencies: { other: url } });
    await want({ recharts: '1.0.0' });
    await expect(install()).rejects.toMatchObject({ code: 'PACKAGE_NOT_FROM_REGISTRY' });
    expect(existsSync(inApp('node_modules'))).toBe(false);
  });

  it("ignores the user's npm settings", async () => {
    await publishCharts(registry);
    const elsewhere = 'http://127.0.0.1:1/';
    const home = join(test.folder, 'home');
    await mkdir(home);
    await writeFile(join(home, '.npmrc'), `registry=${elsewhere}\n@deep:registry=${elsewhere}\n`);
    vi.stubEnv('HOME', home);
    vi.stubEnv('USERPROFILE', home);
    vi.stubEnv('npm_config_@deep:registry', elsewhere);
    await test.write('.npmrc', `@deep:registry=${elsewhere}\n`);
    await want({ recharts: '1.0.0' });
    await install();
    expect(existsSync(inApp('node_modules/@deep/est'))).toBe(true);
  });

  it('installs compiled packages again when Node changes, but not others', async () => {
    const folder = join(test.folder, 'compiled');
    await mkdir(folder);
    await writeFile(join(folder, 'addon.node'), '');
    await registry.publish({ name: 'plain' });
    await registry.publish({ name: 'compiled', folder });

    await want({ plain: '1.0.0' });
    await install();
    test.situation.node = { ...OTHER_NODE, source: node.source };
    vi.spyOn(process.versions, 'modules', 'get').mockReturnValue('999');
    expect(await test.installer.isOutdated(test.app)).toBe(false);

    vi.restoreAllMocks();
    test.situation.node = node;
    await want({ compiled: '1.0.0' });
    await install();
    vi.spyOn(process.versions, 'modules', 'get').mockReturnValue('999');
    test.situation.node = { ...OTHER_NODE, source: node.source };
    expect(await test.installer.isOutdated(test.app)).toBe(true);
  });
});

describe('packages the user installed', () => {
  beforeEach(async () => {
    await registry.publish({ name: 'zod' });
    await want({ zod: '1.0.0' });
  });

  it('are never changed', async () => {
    await mkdir(inApp('node_modules/mine'), { recursive: true });
    await install();
    expect(await readdir(inApp('node_modules'))).toEqual(['mine']);
  });

  it("include Offtab's, once the user runs npm in the folder", async () => {
    await install();
    await test.write('node_modules/.package-lock.json', '{ "packages": {} }');
    await want({ zod: '1.0.0', missing: '1.0.0' });
    expect(await test.installer.isOutdated(test.app)).toBe(false);
  });

  it.each(['yarn.lock', 'bun.lock', 'pnpm-workspace.yaml'])(
    'are up to them with a %s',
    async (file) => {
      await test.write(file, '');
      await install();
      expect(existsSync(inApp('node_modules'))).toBe(false);
    },
  );
});

describe('versions', () => {
  it("come from the app's package-lock.json, even if they're new", async () => {
    await registry.publish({ name: 'zod', version: '1.0.0' });
    await want({ zod: '^1.0.0' });
    const packages = {
      '': { dependencies: { zod: '^1.0.0', gone: 'file:gone' } },
      'node_modules/zod': { version: '1.0.0' },
      gone: { version: '1.0.0', dev: true },
      'node_modules/gone': { resolved: 'gone', link: true, dev: true },
    };
    const lockfile = JSON.stringify({ lockfileVersion: 3, packages });
    await test.write('package-lock.json', lockfile);
    await registry.publish({ name: 'zod', version: '1.1.0' });
    await install();
    expect(await test.read('node_modules/zod/package.json')).toContain('"version":"1.0.0"');
    expect(await test.read('package-lock.json')).toBe(lockfile);
  });

  it('use pnpm for a pnpm-lock.yaml', async () => {
    await registry.publish({ name: 'zod' });
    test.situation.node = NODE_WITHOUT_NPM;
    await test.packages.add(test.app, 'zod');
    test.situation.node = TEST_NODE;
    expect(await test.installer.isOutdated(test.app)).toBe(false);
    await rm(inApp('node_modules'), { recursive: true });
    await install();
    expect(await test.readLog()).not.toContain('npm: ci');
    expect(existsSync(inApp('node_modules/zod'))).toBe(true);
  });
});

it("removes Offtab's packages when the app needs none", async () => {
  await registry.publish({ name: 'zod' });
  await want({ zod: '1.0.0' });
  await install();
  await want({});
  await install();
  expect(await readdir(test.app.path)).toEqual(['package.json']);
});

it("doesn't install for an app that comes built and has no backend", async () => {
  await want({ missing: '1.0.0' });
  const manifest = { ...test.app.manifest, backend: undefined };
  expect(await test.installer.isOutdated({ ...test.app, manifest })).toBe(false);
});
