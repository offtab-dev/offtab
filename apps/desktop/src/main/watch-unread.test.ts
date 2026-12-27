import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_NOTIFICATION_LIMITS } from '../shared/notification-limits';
import { loadNotifications } from './notification-store';
import { watchUnread } from './watch-unread';

const GOAL = { app: 'matchday', title: 'Goal', body: '1-0', target: null };

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'offtab-unread-'));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

it('only speaks up when the first arrives and the last is read or removed', async () => {
  const store = await loadNotifications(
    () => DEFAULT_NOTIFICATION_LIMITS,
    join(folder, 'notifications.json'),
  );
  const listener = vi.fn();
  watchUnread(store, listener);
  expect(listener.mock.calls).toEqual([[false]]);

  const first = store.add(GOAL);
  const second = store.add(GOAL);
  expect(listener.mock.calls).toEqual([[false], [true]]);

  store.markRead([first.id]);
  expect(listener).toHaveBeenCalledTimes(2);
  store.remove([second.id]);
  expect(listener.mock.calls).toEqual([[false], [true], [false]]);
});

it('starts with what was unread before a restart', async () => {
  const file = join(folder, 'notifications.json');
  (await loadNotifications(() => DEFAULT_NOTIFICATION_LIMITS, file)).add(GOAL);
  const listener = vi.fn();
  watchUnread(await loadNotifications(() => DEFAULT_NOTIFICATION_LIMITS, file), listener);
  expect(listener.mock.calls).toEqual([[true]]);
});
