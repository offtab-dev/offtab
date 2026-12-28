import { expect, it } from 'vitest';
import type { Notification } from '../../../shared/notification';
import { groupNotifications } from './group-notifications';

const sent = (app: string, createdAt: number): Notification => ({
  id: String(createdAt),
  app,
  title: 'Hello',
  body: '',
  target: null,
  createdAt,
  isRead: false,
});

it('puts the newest first, in each app and between apps', () => {
  const look = { displayName: 'Notes', icon: 'Pen', color: 'teal' as const };
  const apps = [{ name: 'notes', ...look }];
  const [first, second, third] = [sent('notes', 1), sent('gone', 2), sent('notes', 3)];
  expect(groupNotifications([first, second, third], apps)).toEqual([
    { app: 'notes', ...look, notifications: [third, first] },
    { app: 'gone', displayName: 'gone', icon: null, color: null, notifications: [second] },
  ]);
});
