import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NpmRegistry } from '../../e2e/npm-registry';
import { makeNpmTestApp, NODE_WITHOUT_NPM, publishCharts } from '../../e2e/npm-test-app';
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
  test.situation.node = NODE_WITHOUT_NPM;
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await test.close();
});

const inApp = (path: string): string => join(app.path, path);

describe('what it refuses', () => {
  it('a new version, however deep, before any download', async () => {
    await publishCharts(registry, { daysOld: 1 });
    await test.write('package.json', JSON.stringify({ name: 'hello' }));
    await expect(packages.add(app, 'recharts')).rejects.toMatchObject({ code: 'PACKAGE_TOO_NEW' });
    expect(registry.downloads).toEqual([]);
    expect(await readdir(app.path)).toEqual(['package.json']);
    expect(await test.readPackageFile()).toEqual({ name: 'hello' });
  });

  it('a file from somewhere else, however deep', async () => {
    await registry.publish({ name: 'other' });
    // Another name for the same server, so pnpm takes it for another registry.
    const url = `${registry.url.replace('127.0.0.1', 'localhost')}/other/-/other-1.0.0.tgz`;
    await publishCharts(registry, { dependencies: { other: url } });
    await expect(packages.add(app, 'recharts')).rejects.toMatchObject({
      code: 'PACKAGE_NOT_FROM_REGISTRY',
    });
    expect(await readdir(app.path)).toEqual([]);
  });

  it('says what is too new', async () => {
    await registry.publish({ name: 'zod', daysOld: 1 });
    await expect(packages.add(app, 'zod')).rejects.toThrow("no version that's at least 3 days old");
    await test.write('package.json', JSON.stringify({ dependencies: { zod: '1.0.0' } }));
    await expect(test.installer.install(app)).rejects.toThrow(
      "zod 1.0.0 is less than 3 days old, so Offtab didn't download it.",
    );
  });

  it.each(['git+https://example.com/a.git', 'someone/a', 'file:a', 'https://example.com/a.tgz'])(
    'an app that uses %s',
    async (version) => {
      await test.write('package.json', JSON.stringify({ dependencies: { mine: version } }));
      await expect(test.installer.install(app)).rejects.toMatchObject({
        code: 'PACKAGE_NOT_FROM_REGISTRY',
      });
    },
  );

  it.each([
    ['another lockfile', 'app/package-lock.json', '{}'],
    ['its own node_modules', 'app/node_modules/a/index.js', ''],
    ['a workspace around it', 'pnpm-workspace.yaml', ''],
  ])('an app with %s', async (_what, path, text) => {
    await mkdir(join(test.folder, path, '..'), { recursive: true });
    await writeFile(join(test.folder, path), text);
    await expect(packages.add(app, 'zod')).rejects.toMatchObject({
      code: 'PACKAGES_MANAGED_ELSEWHERE',
    });
  });

  it('a lockfile that points somewhere else', async () => {
    await registry.publish({ name: 'zod' });
    await packages.add(app, 'zod');
    const lockfile = await test.read('pnpm-lock.yaml');
    const changed = lockfile.replace(
      '{integrity:',
      '{tarball: http://127.0.0.1:1/a.tgz, integrity:',
    );
    await writeFile(inApp('pnpm-lock.yaml'), changed);
    await expect(test.installer.install(app)).rejects.toMatchObject({
      code: 'PACKAGE_NOT_FROM_REGISTRY',
    });
  });
});
