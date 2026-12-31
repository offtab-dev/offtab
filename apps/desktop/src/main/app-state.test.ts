import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_NOTIFICATION_LIMITS } from '../shared/notification-limits';
import { createAppStateStore } from './app-state';

const INITIAL = {
  hasShownTrayHint: false,
  hasShownKeyringHint: false,
  sidebarCollapsed: false,
  isDoNotDisturb: false,
  notificationLimits: DEFAULT_NOTIFICATION_LIMITS,
  sandboxLevel: 'auto',
  nodeChoice: 'automatic',
  theme: 'dark',
} as const;

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-state-'));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

it("carries on when the state can't be saved, and saves it next time", async () => {
  const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const file = join(folder, 'gone', 'state.json');
  const store = createAppStateStore(INITIAL, logger, file);
  store.update({ theme: 'light' });
  store.saveNow();
  expect(logger.warn).toHaveBeenCalledOnce();
  expect(store.get().theme).toBe('light');

  await mkdir(join(folder, 'gone'));
  store.saveNow();
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ ...INITIAL, theme: 'light' });
});
