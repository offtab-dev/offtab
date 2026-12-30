import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const MS_PER_DAY = 86_400_000;
const LONG_AGO_DAYS = 100;

/** One version of a made-up package. */
export interface TestPackage {
  readonly name: string;
  readonly version?: string;
  readonly daysOld?: number;
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly scripts?: Readonly<Record<string, string>>;
  /** Holds its files. Without one, it's empty. */
  readonly folder?: string;
}

interface Published extends Required<Pick<TestPackage, 'name' | 'version' | 'daysOld'>> {
  readonly manifest: object;
  readonly tarball: Buffer;
}

/** A stand-in for the npm registry, with made-up packages, so tests need no internet. */
export interface NpmRegistry {
  readonly url: string;
  /** The files that were downloaded, such as `charts-1.0.0.tgz`. */
  readonly downloads: readonly string[];
  readonly publish: (item: TestPackage) => Promise<void>;
  readonly close: () => Promise<void>;
}

const pack = async (manifest: object, files?: string): Promise<Buffer> => {
  const folder = await mkdtemp(join(tmpdir(), 'offtab-pack-'));
  try {
    await mkdir(join(folder, 'package'));
    await writeFile(join(folder, 'package/package.json'), JSON.stringify(manifest));
    await writeFile(join(folder, 'package/index.js'), '');
    if (files !== undefined) await cp(files, join(folder, 'package'), { recursive: true });
    await execute('tar', ['-czf', 'package.tgz', 'package'], { cwd: folder });
    return await readFile(join(folder, 'package.tgz'));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
};

const fileNameOf = ({ name, version }: Published): string =>
  `${name.split('/').at(-1) ?? name}-${version}.tgz`;

const describeVersion = (item: Published, url: string): object => ({
  ...item.manifest,
  dist: {
    tarball: `${url}/${item.name}/-/${fileNameOf(item)}`,
    integrity: `sha512-${createHash('sha512').update(item.tarball).digest('base64')}`,
  },
});

const describePackage = (versions: readonly Published[], url: string): object => {
  const timeOf = ({ daysOld }: Published) =>
    new Date(Date.now() - daysOld * MS_PER_DAY).toISOString();
  return {
    name: versions[0]?.name,
    'dist-tags': { latest: versions.at(-1)?.version },
    versions: Object.fromEntries(
      versions.map((each) => [each.version, describeVersion(each, url)]),
    ),
    time: Object.fromEntries(versions.map((each) => [each.version, timeOf(each)])),
  };
};

export const startNpmRegistry = async (): Promise<NpmRegistry> => {
  const published: Published[] = [];
  const downloads: string[] = [];
  let url = '';

  const answer = (request: IncomingMessage): object | Buffer | undefined => {
    const path = decodeURIComponent(request.url ?? '').slice(1);
    const file = published.find((each) => path === `${each.name}/-/${fileNameOf(each)}`);
    if (file) {
      downloads.push(fileNameOf(file));
      return file.tarball;
    }
    const versions = published.filter(({ name }) => name === path);
    return versions.length > 0 ? describePackage(versions, url) : undefined;
  };

  const respond = (request: IncomingMessage, response: ServerResponse): void => {
    // pnpm waits for connections to close before it exits.
    response.setHeader('Connection', 'close');
    const body = answer(request);
    if (body === undefined) response.writeHead(404).end('{}');
    else response.end(Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };

  const server = createServer(respond);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;

  return {
    url,
    downloads,
    publish: async ({ name, version = '1.0.0', daysOld = LONG_AGO_DAYS, ...rest }) => {
      const { dependencies = {}, scripts = {}, folder } = rest;
      const manifest = { name, version, main: 'index.js', dependencies, scripts };
      const tarball = await pack(manifest, folder);
      published.push({ name, version, daysOld, manifest, tarball });
    },
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
};
