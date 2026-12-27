import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Notification } from '../shared/notification';
import { DEFAULT_NOTIFICATION_LIMITS } from '../shared/notification-limits';
import type { NotificationLimits } from '../shared/notification-limits';
import { loadNotifications, pruneNotifications } from './notification-store';

const DAY_MS = 86_400_000;
const NOW = Date.UTC(2026, 11, 25);
const GOAL = { app: 'matchday', title: 'Goal', body: '1-0', target: null };

let folder: string;
let file: string;
let limits: NotificationLimits;

const load = () => loadNotifications(() => limits, file);

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  folder = await mkdtemp(join(tmpdir(), 'offtab-notifications-'));
  file = join(folder, 'notifications.json');
  limits = DEFAULT_NOTIFICATION_LIMITS;
});

afterEach(async () => {
  vi.useRealTimers();
  await rm(folder, { recursive: true, force: true });
});

const sentAt = (createdAt: number): Notification => ({
  ...GOAL,
  id: String(createdAt),
  createdAt,
  isRead: false,
});

it('remembers notifications, and which are read, after a restart', async () => {
  const store = await load();
  const first = store.add({ ...GOAL, target: { kind: 'route', route: '/scores' } });
  const second = store.add({ ...GOAL, target: { kind: 'link', url: 'https://example.com' } });
  store.markRead([first.id]);

  expect((await load()).getAll()).toEqual([
    { ...first, isRead: true },
    { ...second, isRead: false },
  ]);
});

it('removes notifications, and says when something changed', async () => {
  const store = await load();
  const first = store.add(GOAL);
  const second = store.add(GOAL);
  const revision = store.getRevision();
  store.remove([first.id]);
  expect(store.getAll()).toEqual([second]);
  expect(store.getRevision()).toBeGreaterThan(revision);
  expect((await load()).getAll()).toEqual([second]);
});

it('keeps notifications for 30 days', () => {
  const kept = sentAt(NOW - 30 * DAY_MS);
  expect(pruneNotifications([sentAt(kept.createdAt - 1), kept], NOW, limits)).toEqual([kept]);
});

it('keeps the newest 1,000', () => {
  const all = Array.from({ length: 1002 }, (_, index) => sentAt(NOW + index));
  expect(pruneNotifications(all, NOW, limits)).toEqual(all.slice(2));
});

it('prunes when it loads and when it adds', async () => {
  (await load()).add(GOAL);
  vi.setSystemTime(NOW + 20 * DAY_MS);
  const store = await load();
  const second = store.add(GOAL);
  expect(store.getAll()).toHaveLength(2);

  vi.setSystemTime(NOW + 31 * DAY_MS);
  expect((await load()).getAll()).toEqual([second]);
  const third = store.add(GOAL);
  expect(store.getAll()).toEqual([second, third]);
});

it('uses new limits straight away', async () => {
  const store = await load();
  store.add(GOAL);
  vi.setSystemTime(NOW + 10 * DAY_MS);
  const second = store.add(GOAL);
  const revision = store.getRevision();
  store.prune();
  expect(store.getRevision()).toBe(revision);

  limits = { days: 7, count: 500 };
  store.prune();
  expect(store.getAll()).toEqual([second]);
  expect((await load()).getAll()).toEqual([second]);
});

it('starts empty when the file is missing or corrupt', async () => {
  expect((await load()).getAll()).toEqual([]);
  await writeFile(file, '[{ "id": ');
  expect((await load()).getAll()).toEqual([]);
});
