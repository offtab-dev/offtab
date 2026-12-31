import { manifestSchema } from '@offtab/manifest/manifest-schema';
import { beforeEach, expect, it, vi } from 'vitest';
import type { UsableApp } from './app-catalogue';
import { installAndBuild } from './install-and-build';

const make = (name: string): UsableApp => ({
  folder: name,
  path: `/${name}`,
  manifest: manifestSchema.parse({ name, version: '1.0.0', displayName: name, description: 'Hi.' }),
});

const steps: string[] = [];
const isOutdated = vi.fn((app: UsableApp) => Promise.resolve(app.manifest.name === 'old'));
const install = vi.fn<(app: UsableApp) => Promise<void>>();
const note = vi.fn();
const logger = { warn: vi.fn() };

const record =
  (step: string) =>
  (...apps: readonly UsableApp[]): Promise<void> => {
    steps.push([step, ...apps.map(({ manifest }) => manifest.name)].join(' '));
    return Promise.resolve();
  };

const builder = installAndBuild({
  builder: { build: record('build'), buildChanged: (apps) => record('buildChanged')(...apps) },
  packages: { isOutdated, install },
  backends: {
    whileStopped: async (name, action) => {
      steps.push(`stop ${name}`);
      await action();
      steps.push(`start ${name}`);
    },
  },
  openLog: () => ({ note, write: vi.fn(), close: vi.fn(), getFile: () => 0 }),
  logger,
});

beforeEach(() => {
  steps.length = 0;
  vi.clearAllMocks();
  install.mockImplementation(record('install'));
});

it('installs before it builds', async () => {
  await builder.build(make('new'));
  expect(steps).toEqual(['install new', 'build new']);
});

it("doesn't build if the packages fail, and logs why", async () => {
  install.mockRejectedValue(new Error('No internet'));
  await expect(builder.build(make('new'))).rejects.toThrow('No internet');
  expect(steps).toEqual([]);
  expect(note).toHaveBeenCalledWith('packages', 'Error: No internet');
});

it("doesn't wait for packages as Offtab opens, and holds only that app's backend", async () => {
  let finish = (): void => undefined;
  install.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
  await builder.buildChanged([make('old'), make('ready')]);
  expect(steps).toEqual(['stop old', 'buildChanged ready']);

  finish();
  await vi.waitFor(() => {
    expect(steps.slice(2)).toEqual(['build old', 'start old']);
  });
});

it('starts an app with its old packages if the new ones fail', async () => {
  install.mockRejectedValue(new Error('No internet'));
  await builder.buildChanged([make('old')]);
  await vi.waitFor(() => {
    expect(steps).toContain('start old');
  });
  expect(steps).toEqual(['stop old', 'buildChanged', 'buildChanged old', 'start old']);
  expect(logger.warn).toHaveBeenCalledOnce();
});
