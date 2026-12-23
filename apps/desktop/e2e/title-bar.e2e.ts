import { expect, test } from './fixtures';

const isMac = process.platform === 'darwin';

test('the title bar shows where you are', async ({ window }) => {
  const breadcrumb = window.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(breadcrumb).toHaveText('Apps/Manage apps');

  await window.getByRole('link', { name: 'Schedules' }).click();
  await expect(breadcrumb).toHaveText('Schedules');
});

test('the window has no system frame', async ({ app, window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();
  // Frameless: the page fills the whole window, with no title bar above it.
  const [content, outer] = await app.evaluate(({ BrowserWindow }) => {
    const main = BrowserWindow.getAllWindows()[0];
    return [main?.getContentBounds().height, main?.getBounds().height];
  });
  expect(content).toBe(outer);
});

test('window controls minimise, maximise and close', async ({ app, window }) => {
  test.skip(isMac, 'macOS uses its own traffic lights');
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();

  // CI's virtual display has no window manager to act on these, so record the calls instead.
  await app.evaluate(({ BrowserWindow }) => {
    const main = BrowserWindow.getAllWindows()[0];
    if (!main) return;
    const calls: string[] = [];
    Object.assign(globalThis, { windowCalls: calls });
    main.minimize = () => calls.push('minimize');
    main.maximize = () => calls.push('maximize');
  });
  await window.getByRole('button', { name: 'Minimise' }).click();
  await window.getByRole('button', { name: 'Maximise' }).click();
  await expect
    .poll(() => app.evaluate(() => (globalThis as { windowCalls?: string[] }).windowCalls))
    .toEqual(['minimize', 'maximize']);

  await window.getByRole('button', { name: 'Close' }).click();
  await expect
    .poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible()))
    .toBe(false);
});

// Playwright's key presses go to the page and never reach Electron's menu shortcuts, so check
// the menu instead. A real Ctrl+Q was checked by hand on Linux.
test('the menu quits Offtab with Ctrl+Q or Cmd+Q', async ({ app, window }) => {
  await expect(window.getByRole('heading', { level: 1 })).toBeVisible();
  const quit = await app.evaluate(({ Menu }) => {
    const items = Menu.getApplicationMenu()?.items.flatMap((item) => item.submenu?.items ?? []);
    const item = items?.find((candidate) => candidate.role === 'quit');
    return { exists: item !== undefined, accelerator: item?.accelerator };
  });
  expect(quit.exists).toBe(true);
  // On macOS the system runs the standard Quit item and its Cmd+Q, so code can't click it.
  if (isMac) return;

  expect(quit.accelerator).toBe('CommandOrControl+Q');
  const exited = new Promise((resolve) => app.process().once('exit', resolve));
  await app.evaluate(({ Menu }) => {
    const items = Menu.getApplicationMenu()?.items.flatMap((item) => item.submenu?.items ?? []);
    items?.find((candidate) => candidate.role === 'quit')?.click();
  });
  await exited;
});

test('the sidebar collapses to icons and stays collapsed after a restart', async ({
  launchApp,
}) => {
  // Two launches and quits, which take a while on CI's macOS runners.
  test.slow();
  const first = await launchApp();
  const window = await first.firstWindow();
  const sidebar = window.getByRole('navigation', { name: 'Main' });
  await window.getByRole('button', { name: 'Collapse sidebar' }).click();

  // Labels are visually hidden but still name the links, and show as tooltips.
  const schedules = sidebar.getByRole('link', { name: 'Schedules' });
  await expect(schedules).toHaveAttribute('title', 'Schedules');
  await expect.poll(async () => (await sidebar.boundingBox())?.width).toBe(60);
  await first.close();

  const second = await launchApp();
  const reopened = await second.firstWindow();
  await expect(reopened.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();

  await reopened.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(reopened.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  await expect
    .poll(
      async () => (await reopened.getByRole('navigation', { name: 'Main' }).boundingBox())?.width,
    )
    .toBe(232);
  await second.close();
});
