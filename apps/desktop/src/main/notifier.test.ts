import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import type { NewNotification, Notification, NotificationTarget } from '../shared/notification';
import type { AppSummary } from '../shared/app-summary';
import type { UsableApp } from './app-catalogue';
import { createNotifier } from './notifier';
import type { Popup } from './popup';

const GOAL = { app: 'matchday', title: 'Goal', body: '1-0' };

const setUp = ({ isEnabled = true, isDoNotDisturb = false } = {}) => {
  const summary = { name: 'matchday', displayName: 'Matchday', isEnabled } as AppSummary;
  const usable = { path: '/apps/matchday', manifest: { iconPath: 'icon.png' } } as UsableApp;
  const popups: Popup[] = [];
  let saved: Notification | undefined;
  const deps = {
    catalogue: { list: () => [summary], find: () => usable },
    notifications: {
      add: vi.fn((notification: NewNotification) => {
        saved = { ...notification, id: 'one', createdAt: 0, isRead: false };
        return saved;
      }),
      getAll: () => (saved ? [saved] : []),
      markRead: vi.fn(),
    },
    isDoNotDisturb: () => isDoNotDisturb,
    showPopup: (popup: Popup) => {
      popups.push(popup);
    },
    openPage: vi.fn(),
    openLink: vi.fn(),
    logger: { warn: vi.fn() },
  };
  const notifier = createNotifier(deps);
  const send = (target: NotificationTarget | null): void => {
    notifier.send({ ...GOAL, target });
  };
  return { ...deps, notifier, popups, send, open: notifier.open };
};

it("saves the notification and shows the app's name and icon", () => {
  const { notifications, popups, send } = setUp();
  send(null);
  expect(notifications.add).toHaveBeenCalledWith({ ...GOAL, target: null });
  const iconPath = join('/apps/matchday', 'icon.png');
  expect(popups).toEqual([
    expect.objectContaining({ title: 'Matchday: Goal', body: '1-0', iconPath }),
  ]);
});

it('cuts long text short', () => {
  const { notifications, notifier, popups } = setUp();
  notifier.send({ app: 'matchday', title: 'a'.repeat(101), body: 'b'.repeat(1001), target: null });
  const title = `${'a'.repeat(99)}…`;
  const body = `${'b'.repeat(999)}…`;
  expect(notifications.add).toHaveBeenCalledWith({ app: 'matchday', title, body, target: null });
  expect(popups).toEqual([expect.objectContaining({ title: `Matchday: ${title}`, body })]);
});

it.each([
  [null, '/apps/matchday'],
  [{ kind: 'route', route: '/' }, '/apps/matchday'],
  [{ kind: 'route', route: '/scores' }, '/apps/matchday/scores'],
] as const)('opens %j in Offtab and marks it read', (target, path) => {
  const { notifications, openLink, openPage, popups, send } = setUp();
  send(target);
  expect(notifications.markRead).not.toHaveBeenCalled();
  popups[0]?.onClick();
  expect(notifications.markRead).toHaveBeenCalledWith(['one']);
  expect(openPage).toHaveBeenCalledWith(path);
  expect(openLink).not.toHaveBeenCalled();
});

it('saves notifications without a pop-up while on do not disturb', () => {
  const { notifications, open, openPage, popups, send } = setUp({ isDoNotDisturb: true });
  send({ kind: 'route', route: '/scores' });
  expect(notifications.add).toHaveBeenCalled();
  expect(popups).toEqual([]);

  open('one');
  expect(notifications.markRead).toHaveBeenCalledWith(['one']);
  expect(openPage).toHaveBeenCalledWith('/apps/matchday/scores');
});

it('opens a link outside Offtab', () => {
  const { openLink, openPage, popups, send } = setUp();
  send({ kind: 'link', url: 'https://example.com/match' });
  popups[0]?.onClick();
  expect(openLink).toHaveBeenCalledWith('https://example.com/match');
  expect(openPage).not.toHaveBeenCalled();
});

it.each(['file:///etc/passwd', 'mailto:a@example.com', 'offtab://ui', 'example.com', ''])(
  'refuses the link "%s"',
  (url) => {
    const { notifications, popups, send } = setUp();
    expect(() => {
      send({ kind: 'link', url });
    }).toThrow('must be http or https');
    expect(notifications.add).not.toHaveBeenCalled();
    expect(popups).toEqual([]);
  },
);

it("refuses a route that doesn't start with /", () => {
  const { send } = setUp();
  expect(() => {
    send({ kind: 'route', route: 'scores' });
  }).toThrow('must start with /');
});

it("refuses an app that isn't on", () => {
  const { notifications, send } = setUp({ isEnabled: false });
  expect(() => {
    send(null);
  }).toThrow("isn't on");
  expect(notifications.add).not.toHaveBeenCalled();
});

it("opens a notification even if it can't be marked read", () => {
  const { notifications, popups, send, openPage, logger } = setUp();
  send(null);
  notifications.markRead.mockImplementation(() => {
    throw new Error('The disk is full');
  });
  popups[0]?.onClick();
  expect(openPage).toHaveBeenCalledWith('/apps/matchday');
  expect(logger.warn).toHaveBeenCalled();
});
