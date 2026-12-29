import { join } from 'node:path';
import { createApp } from '@offtab/create-app/create-app';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';

test('an app made from the starter template works as it is', async ({ home, window }) => {
  // Nothing is installed or built first.
  await createApp('rain-check', join(home.dir, 'offtab-apps'));

  await window.getByRole('switch', { name: 'Enable Rain check' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Rain check').click();
  const main = window.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Rain check');
  // From Tailwind, so the stylesheet was built and loaded.
  await expect(main.locator('.px-7')).toHaveCSS('padding-left', '28px');
  await main.getByRole('button', { name: 'Say hello' }).click();
  await expect(main).toContainText('Hellos so far: 1');
});
