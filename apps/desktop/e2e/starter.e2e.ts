import type { OfftabApi } from '../src/preload';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';

test('an app made from the starter template works as it is', async ({ window }) => {
  // Nothing is installed or built first.
  await window.evaluate(async () => {
    const { offtab } = globalThis as unknown as { offtab: OfftabApi };
    await offtab.invoke('apps.create', { displayName: 'Rain check' });
  });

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
