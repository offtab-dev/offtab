import { expect, test } from './fixtures';

test('opens on Manage apps from the offtab:// protocol', async ({ window }) => {
  await expect(window).toHaveURL('offtab://ui/index.html#/apps');
  await expect(window.getByRole('heading', { level: 1 })).toHaveText('Manage apps');
});

test('the sidebar routes to each page', async ({ window }) => {
  const sidebar = window.getByRole('navigation', { name: 'Main' });
  await expect(sidebar.getByRole('link')).toHaveText([
    'Manage apps',
    'Schedules',
    'Notifications',
    'Settings',
  ]);

  for (const page of ['Schedules', 'Notifications', 'Settings', 'Manage apps']) {
    await sidebar.getByRole('link', { name: page }).click();
    await expect(window.getByRole('heading', { level: 1 })).toHaveText(page);
  }
});

test('closing the window hides it and keeps Offtab running', async ({ app, window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();

  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.close();
  });

  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().map((each) => each.isVisible()),
      ),
    )
    .toEqual([false]);
});
