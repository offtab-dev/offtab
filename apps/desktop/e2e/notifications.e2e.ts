import { expect, test } from './fixtures';
import {
  clickLastPopup,
  openedLinks,
  popupTitles,
  readSaved,
  recordPopups,
  send,
  turnOnApp,
} from './matchday';

test('clicking a pop-up opens its page, even when the window is hidden', async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  await send(window, 'Goal', { kind: 'route', route: '/scores' });
  expect(await popupTitles(app)).toEqual(['Matchday: Goal']);
  expect(await readSaved(home)).toEqual([{ title: 'Goal', isRead: false }]);

  await window.evaluate(() => {
    Object.assign(globalThis, { hasReloaded: false });
  });
  // macOS has no Close button on the page.
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.close();
  });
  const isVisible = () =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible());
  await expect.poll(isVisible).toBe(false);

  await clickLastPopup(app);
  await expect.poll(isVisible).toBe(true);
  const main = window.getByRole('main');
  await expect(main).toHaveText('More from Matchday 1.0.0');
  expect(await readSaved(home)).toEqual([{ title: 'Goal', isRead: true }]);

  // Already on that page.
  await clickLastPopup(app);
  await expect(main).toHaveText('More from Matchday 1.0.0');
  expect(await window.evaluate(() => Reflect.get(globalThis, 'hasReloaded') as unknown)).toBe(
    false,
  );
});

test('clicking a pop-up opens its link in the browser, but only a web link', async ({
  app,
  home,
  window,
}) => {
  await turnOnApp(home, window);
  await recordPopups(app);
  await send(window, 'Report', { kind: 'link', url: 'https://example.com/report' });
  await clickLastPopup(app);
  expect(await openedLinks(app)).toEqual(['https://example.com/report']);
  await expect(window).toHaveURL(/#\/apps$/);

  const unsafe = send(window, 'Passwords', { kind: 'link', url: 'file:///etc/passwd' });
  await expect(unsafe).rejects.toThrow('INVALID_LINK');
  expect(await popupTitles(app)).toEqual(['Matchday: Report']);
});
