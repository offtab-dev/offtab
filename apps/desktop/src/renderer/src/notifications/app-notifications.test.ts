import type { AppNotification, NotifyOptions } from '@offtab/app-sdk';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Notification } from '../../../shared/notification';
import { createAppNotifications } from './app-notifications';
import { useNotificationsStore } from './notifications-store';

const make = (id: string, app: string, isRead = false): Notification => ({
  id,
  app,
  title: 'Goal',
  body: '1-0',
  target: null,
  createdAt: 0,
  isRead,
});

const OWN: AppNotification = { id: 'a', title: 'Goal', body: '1-0', createdAt: 0, isRead: false };

let saved: readonly Notification[];
const invoke = vi.fn<(channel: string, request: unknown) => Promise<unknown>>((channel) => {
  const list = { revision: 1, notifications: saved };
  return Promise.resolve(channel === 'notifications.list' ? list : undefined);
});

beforeEach(() => {
  saved = [];
  invoke.mockClear();
  useNotificationsStore.setState({ notifications: [], revision: null });
  vi.stubGlobal('window', { offtab: { invoke } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  [{}, null],
  [{ link: 'https://example.com' }, { kind: 'link', url: 'https://example.com' }],
  [{ route: '/scores' }, { kind: 'route', route: '/scores' }],
])('sends %j with the target %j', async (options, target) => {
  await createAppNotifications('matchday').notify({ title: 'Goal', body: '1-0', ...options });
  const request = { app: 'matchday', title: 'Goal', body: '1-0', target };
  expect(invoke).toHaveBeenCalledWith('notifications.send', request);
});

it('refuses a link and a route together', async () => {
  const both = { title: 'Goal', body: '1-0', link: 'https://example.com', route: '/' };
  const sent = createAppNotifications('matchday').notify(both as unknown as NotifyOptions);
  await expect(sent).rejects.toThrow('not both');
  expect(invoke).not.toHaveBeenCalled();
});

it("lists only the app's own notifications", async () => {
  saved = [
    { ...make('a', 'matchday'), target: { kind: 'route', route: '/scores' } },
    make('b', 'other'),
    { ...make('c', 'matchday'), target: { kind: 'link', url: 'https://example.com' } },
  ];
  expect(await createAppNotifications('matchday').listNotifications()).toEqual([
    { ...OWN, route: '/scores' },
    { ...OWN, id: 'c', link: 'https://example.com' },
  ]);
});

it.each([
  [undefined, ['a', 'c']],
  [['c', 'other'], ['c']],
])("marks %j read, and never another app's", async (ids, read) => {
  saved = [make('a', 'matchday'), make('other', 'other'), make('c', 'matchday')];
  await createAppNotifications('matchday').ackNotifications(ids);
  expect(invoke).toHaveBeenCalledWith('notifications.markRead', { ids: read });
});

it("tells the app about each of its new notifications once, until it's stopped", () => {
  const listener = vi.fn();
  const own = make('a', 'matchday');
  useNotificationsStore.setState({ notifications: [make('old', 'matchday')] });
  const stop = createAppNotifications('matchday').onNotification(listener);

  useNotificationsStore.setState({ notifications: [own, make('b', 'other')] });
  useNotificationsStore.setState({ notifications: [{ ...own, isRead: true }] });
  stop();
  useNotificationsStore.setState({ notifications: [make('c', 'matchday')] });
  expect(listener.mock.calls).toEqual([[OWN]]);
});

it("reports a listener's error without stopping the others", () => {
  const report = vi.fn();
  vi.stubGlobal('reportError', report);
  const error = new Error('Broken');
  const { onNotification } = createAppNotifications('matchday');
  const listener = vi.fn();
  const stops = [
    onNotification(() => {
      throw error;
    }),
    onNotification(listener),
  ];
  useNotificationsStore.setState({ notifications: [make('a', 'matchday')] });
  for (const stop of stops) stop();
  expect(report).toHaveBeenCalledWith(error);
  expect(listener).toHaveBeenCalledOnce();
});
