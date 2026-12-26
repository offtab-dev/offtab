import { expect, test } from './fixtures';
import { openDetails, sidebarLink } from './links';
import { openedLinks, popupTitles, readSaved, recordPopups, send, turnOnApp } from './matchday';

test('the bell counts unread notifications, and its panel opens, reads and clears them', async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  const bell = window.getByRole('button', { name: 'Notifications' });
  const panel = window.getByRole('dialog', { name: 'Notifications' });
  await expect(bell).toHaveText('Notifications');
  await send(window, 'Kick-off', null);
  await send(window, 'Report', { kind: 'link', url: 'https://example.com/report' });
  await send(window, 'Goal', { kind: 'route', route: '/scores' });
  await expect(bell).toHaveText('Notifications3');

  await bell.click();
  const rows = panel.getByRole('region', { name: 'Matchday' }).getByRole('listitem');
  await expect(rows).toContainText(['Goal', 'Report', 'Kick-off']);
  // It updates while it's open.
  await send(window, 'Full time', null);
  await expect(rows).toHaveCount(4);
  await expect(bell).toHaveText('Notifications4');

  await rows.filter({ hasText: 'Full time' }).hover();
  await rows.filter({ hasText: 'Full time' }).getByRole('button', { name: 'Mark read' }).click();
  await expect(bell).toHaveText('Notifications3');
  await rows.getByRole('button', { name: 'Goal' }).click();
  await expect(panel).toBeHidden();
  await expect(window).toHaveURL(/#\/apps\/matchday\/scores$/);
  await expect(bell).toHaveText('Notifications2');

  await bell.click();
  await rows.getByRole('button', { name: 'Report' }).click();
  await expect.poll(() => openedLinks(app)).toEqual(['https://example.com/report']);
  await bell.click();
  await panel.getByRole('button', { name: 'Mark all read' }).click();
  await expect(bell).toHaveText('Notifications');
  await panel.getByRole('button', { name: 'Clear' }).click();
  await expect(rows).toHaveCount(0);
  expect(await readSaved(home)).toEqual([]);

  await window.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(bell).toBeFocused();
});

test('do not disturb keeps notifications in the panel without pop-ups, even after a reload', async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  const panel = window.getByRole('dialog', { name: 'Notifications' });
  const toggle = panel.getByRole('switch', { name: 'Do not disturb' });

  // The palette opens the panel too.
  await window.getByRole('button', { name: 'Search' }).click();
  await window.keyboard.type('notifications');
  await window.keyboard.press('Enter');
  await toggle.click();
  await expect(toggle).toBeChecked();
  await send(window, 'Goal', null);
  await expect(panel.getByRole('listitem')).toContainText(['Goal']);
  expect(await popupTitles(app)).toEqual([]);

  await window.reload();
  await window.getByRole('button', { name: 'Notifications' }).click();
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await send(window, 'Another goal', null);
  expect(await popupTitles(app)).toEqual(['Matchday: Another goal']);
});

test("an app's row counts its unread notifications, and its details mark them read", async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  const row = sidebarLink(window, 'Matchday');
  const bell = window.getByRole('button', { name: 'Notifications' });
  await openDetails(window, 'Matchday');
  const markRead = window.getByRole('main').getByRole('button', { name: 'Mark as read' });
  await expect(window.getByRole('button', { name: 'Show in folder' })).toBeVisible();
  await expect(markRead).toBeHidden();

  await send(window, 'Kick-off', null);
  await send(window, 'Goal', null);
  await expect(row).toHaveText('Matchday2');
  await expect(bell).toHaveText('Notifications2');

  await markRead.click();
  await expect(row).toHaveText('Matchday');
  await expect(bell).toHaveText('Notifications');
  await expect(markRead).toBeHidden();
  expect((await readSaved(home)).map(({ isRead }) => isRead)).toEqual([true, true]);
});
