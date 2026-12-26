import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import { sidebarLink } from './links';
import { APP_DIR } from './test-home';

/** The first code block in a language. */
const codeIn = (markdown: string, language: string): string =>
  new RegExp(`\`\`\`${language}\\n(.*?)\`\`\``, 's').exec(markdown)?.[1] ?? '';

test('"Make your first app" gives an app that works', async ({ home, window }) => {
  const guide = await readFile(join(APP_DIR, '../../docs/first-app.md'), 'utf8');
  const folder = join(home.dir, 'offtab-apps', 'counter');
  await mkdir(join(folder, 'ui'), { recursive: true });
  await writeFile(join(folder, 'ui', 'index.js'), codeIn(guide, 'js'));
  await writeFile(join(folder, 'app.json'), codeIn(guide, 'json'));

  await window.getByRole('switch', { name: 'Enable Counter' }).click();
  await window.getByRole('button', { name: 'Turn on' }).click();
  await sidebarLink(window, 'Counter').click();
  await window.getByRole('button', { name: 'Counter: 0' }).click();
  await expect(window.getByRole('button', { name: 'Counter: 1' })).toBeVisible();
});
