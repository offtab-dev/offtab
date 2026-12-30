import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NpmRegistry } from '../../e2e/npm-registry';
import { makeNpmTestApp, publishCharts } from '../../e2e/npm-test-app';
import type { NpmTestApp } from '../../e2e/npm-test-app';
import type { NpmPackages } from './npm-packages';

// pnpm starts several times in each test, which is slow on a CI runner.
vi.setConfig({ testTimeout: 60_000 });

let test: NpmTestApp;
let app: NpmTestApp['app'];
let registry: NpmRegistry;
let packages: NpmPackages;

beforeEach(async () => {
  test = await makeNpmTestApp();
  ({ app, registry, packages } = test);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await test.close();
});

const inApp = (path: string): string => join(app.path, path);

describe('add and remove', () => {
  it('installs a package with all it depends on, and keeps the rest of package.json', async () => {
    await publishCharts(registry);
    const others = {
      name: 'hello',
      scripts: { typecheck: 'tsc' },
      devDependencies: { mine: 'file:mine' },
    };
    await test.write('package.json', JSON.stringify(others));
    await packages.add(app, 'recharts');
    expect(await test.readPackageFile()).toEqual({
      ...others,
      dependencies: { recharts: '1.0.0' },
    });
    expect((await readdir(app.path)).sort()).toEqual([
      'node_modules',
      'package.json',
      'pnpm-lock.yaml',
    ]);
    expect(existsSync(inApp('node_modules/@deep/est/index.js'))).toBe(true);

    await packages.remove(app, 'recharts');
    expect(await test.readPackageFile()).toEqual({ ...others, dependencies: {} });
    expect(existsSync(inApp('node_modules'))).toBe(false);
  });

  it('works in a linked app with no package.json', async () => {
    await registry.publish({ name: 'zod' });
    const link = join(test.folder, 'link');
    await symlink(app.path, link, 'junction');
    await packages.add({ ...app, path: link }, 'zod');
    expect(await test.readPackageFile()).toEqual({ dependencies: { zod: '1.0.0' } });
  });

  it("doesn't run a package's install script", async () => {
    const scripts = { postinstall: "node -e \"fs.writeFileSync('ran', '')\"" };
    await registry.publish({ name: 'zod', scripts });
    await packages.add(app, 'zod');
    expect((await readdir(inApp('node_modules/zod'))).sort()).toEqual(['index.js', 'package.json']);
  });

  it('chooses the newest version that is old enough, then keeps it', async () => {
    await registry.publish({ name: 'zod', version: '1.0.0' });
    await registry.publish({ name: 'zod', version: '1.1.0', daysOld: 4 });
    await registry.publish({ name: 'zod', version: '1.2.0', daysOld: 2 });
    await packages.add(app, 'zod');
    await registry.publish({ name: 'zod', version: '1.1.1' });
    await registry.publish({ name: 'clsx' });
    await packages.add(app, 'clsx');
    expect(await test.readPackageFile()).toEqual({ dependencies: { clsx: '1.0.0', zod: '1.1.0' } });
  });

  it("ignores the user's npm settings and the app's hook file", async () => {
    await publishCharts(registry);
    const elsewhere = 'http://127.0.0.1:1/';
    const home = join(test.folder, 'home');
    await mkdir(home);
    await writeFile(join(home, '.npmrc'), `registry=${elsewhere}\n@deep:registry=${elsewhere}\n`);
    vi.stubEnv('HOME', home);
    vi.stubEnv('USERPROFILE', home);
    vi.stubEnv('npm_config_@deep:registry', elsewhere);
    await writeFile(inApp('.npmrc'), `@deep:registry=${elsewhere}\n`);
    await writeFile(inApp('.pnpmfile.cjs'), 'process.exit(1);\n');
    await packages.add(app, 'recharts');
    expect(existsSync(inApp('node_modules/@deep/est'))).toBe(true);
  });
});

describe('failures', () => {
  it('keeps the last working packages', async () => {
    await registry.publish({ name: 'zod' });
    await packages.add(app, 'zod');
    const before = await test.look();

    await expect(packages.add(app, 'ws')).rejects.toMatchObject({ code: 'PACKAGE_NOT_FOUND' });
    expect(await test.look()).toEqual(before);
  });

  it('puts the old packages back when the new ones cannot be saved', async () => {
    await registry.publish({ name: 'zod' });
    await registry.publish({ name: 'clsx' });
    await packages.add(app, 'zod');
    const modules = await readdir(inApp('node_modules'));
    await rm(inApp('pnpm-lock.yaml'));
    await mkdir(inApp('pnpm-lock.yaml/in-the-way'), { recursive: true });
    await expect(packages.add(app, 'clsx')).rejects.toThrow();
    expect(await readdir(inApp('node_modules'))).toEqual(modules);
  });
});

describe('install', () => {
  it('goes back to the versions in a restored lockfile', async () => {
    await registry.publish({ name: 'zod' });
    await registry.publish({ name: 'clsx' });
    await packages.add(app, 'zod');
    const files = ['package.json', 'pnpm-lock.yaml'];
    const saved = await Promise.all(files.map(test.read));
    const before = await test.look();
    await packages.add(app, 'clsx');
    await Promise.all(files.map((file, index) => writeFile(inApp(file), saved[index] ?? '')));

    await packages.install(app);
    expect(await test.look()).toEqual(before);
  });

  it('does nothing when the packages already match, and removes ones no longer needed', async () => {
    await registry.publish({ name: 'zod' });
    await packages.add(app, 'zod');
    const downloaded = registry.downloads.length;
    await packages.install(app);
    expect(registry.downloads).toHaveLength(downloaded);
    await rm(inApp('pnpm-lock.yaml'));
    await rm(inApp('package.json'));
    await packages.install(app);
    expect(await readdir(app.path)).toEqual([]);
  });
});
